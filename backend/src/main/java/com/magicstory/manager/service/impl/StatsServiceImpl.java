package com.magicstory.manager.service.impl;

import com.magicstory.manager.dto.CustomerResponse;
import com.magicstory.manager.dto.CustomerStatsResponse;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.dto.SeriesPointResponse;
import com.magicstory.manager.dto.StatsMetricsResponse;
import com.magicstory.manager.dto.StatsOverviewResponse;
import com.magicstory.manager.dto.StatsRange;
import com.magicstory.manager.dto.TopCustomerMetricResponse;
import com.magicstory.manager.entity.Customer;
import com.magicstory.manager.entity.Product;
import com.magicstory.manager.exception.BadRequestException;
import com.magicstory.manager.exception.NotFoundException;
import com.magicstory.manager.repository.CustomerRepository;
import com.magicstory.manager.service.StatsService;
import com.magicstory.manager.util.EntityMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.bson.types.Decimal128;
import org.bson.types.ObjectId;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class StatsServiceImpl implements StatsService {

    private final MongoTemplate mongoTemplate;
    private final CustomerRepository customerRepository;

    @Override
    public StatsOverviewResponse getOverview(StatsRange range, LocalDate from, LocalDate to, String customerId) {
        StatsRange safeRange = range == null ? StatsRange.WEEKLY : range;
        LocalDate safeTo = to == null ? LocalDate.now() : to;
        LocalDate safeFrom = from == null ? defaultFrom(safeRange, safeTo) : from;

        if (safeFrom.isAfter(safeTo)) {
            throw new BadRequestException("'from' date cannot be after 'to' date");
        }

        if (customerId != null && !customerId.isBlank()) {
            validateCustomer(customerId);
        }

        Instant fromInstant = safeFrom.atStartOfDay(ZoneId.systemDefault()).toInstant();
        Instant toExclusive = safeTo.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant();

        long newCustomersCount = countNewCustomers(fromInstant, toExclusive, customerId);
        StatsMetricsResponse allProducts = aggregateMetrics(fromInstant, toExclusive, customerId, newCustomersCount);
        // Keep the field for backward compatibility, but use status-independent totals.
        StatsMetricsResponse soldOnly = copyMetrics(allProducts);

        List<TopCustomerMetricResponse> baseTopCustomers = aggregateTopCustomers(fromInstant, toExclusive, customerId);

        return StatsOverviewResponse.builder()
            .range(safeRange)
            .from(fromInstant)
            .to(toExclusive.minusMillis(1))
            .customerId(customerId)
            .allProducts(allProducts)
            .soldOnly(soldOnly)
            .topCustomersByProductCount(sortTopCustomers(baseTopCustomers, Comparator.comparingLong(TopCustomerMetricResponse::getProductCount).reversed()))
            .topCustomersByRevenue(sortTopCustomers(baseTopCustomers, Comparator.comparing(TopCustomerMetricResponse::getTotalRevenue).reversed()))
            .topCustomersByProfit(sortTopCustomers(baseTopCustomers, Comparator.comparing(TopCustomerMetricResponse::getTotalProfit).reversed()))
            .revenueOverTime(aggregateProductSeries(fromInstant, toExclusive, customerId, safeRange, numericFieldExpression("salePrice")))
            .profitOverTime(aggregateProductSeries(fromInstant, toExclusive, customerId, safeRange, productProfitExpression()))
            .productsAddedOverTime(aggregateProductSeries(fromInstant, toExclusive, customerId, safeRange, 1))
            .newCustomersOverTime(aggregateCustomerSeries(fromInstant, toExclusive, customerId, safeRange))
            .latestAddedProducts(findLatestProducts("createdAt", fromInstant, toExclusive, customerId))
            .latestUpdatedProducts(findLatestProducts("updatedAt", fromInstant, toExclusive, customerId))
            .build();
    }

    @Override
    public CustomerStatsResponse getCustomerStats(String customerId, LocalDate from, LocalDate to) {
        Customer customer = validateCustomer(customerId);

        StatsRange range = StatsRange.MONTHLY;
        if (from != null && to != null) {
            long days = ChronoUnit.DAYS.between(from, to);
            if (days <= 7) {
                range = StatsRange.WEEKLY;
            } else if (days > 90) {
                range = StatsRange.YEARLY;
            }
        }

        StatsOverviewResponse overview = getOverview(range, from, to, customerId);
        CustomerResponse customerResponse = EntityMapper.toCustomerResponse(customer);

        return CustomerStatsResponse.builder()
            .customer(customerResponse)
            .overview(overview)
            .build();
    }

    private StatsMetricsResponse aggregateMetrics(
        Instant from,
        Instant toExclusive,
        String customerId,
        long newCustomersCount
    ) {
        List<Document> pipeline = new ArrayList<>();
        pipeline.add(new Document("$match", productMatch(from, toExclusive, customerId)));
        pipeline.add(new Document("$group", new Document("_id", null)
            .append("totalProductsAdded", new Document("$sum", 1))
            .append("totalSalesCount", new Document("$sum", 1))
            .append("totalRevenue", new Document("$sum", numericFieldExpression("salePrice")))
            .append("totalCost", new Document("$sum", numericFieldExpression("costPrice")))
            .append("totalProfit", new Document("$sum", productProfitExpression()))
            .append("averageSalePrice", new Document("$avg", numericFieldExpression("salePrice")))));
        pipeline.add(new Document("$project", new Document("_id", 0)
            .append("totalProductsAdded", 1)
            .append("totalSalesCount", 1)
            .append("totalRevenue", 1)
            .append("totalCost", 1)
            .append("totalProfit", 1)
            .append("averageSalePrice", 1)));

        List<Document> rows = mongoTemplate.getCollection("products").aggregate(pipeline).into(new ArrayList<>());
        if (rows.isEmpty()) {
            return StatsMetricsResponse.builder()
                .totalProductsAdded(0L)
                .totalSalesCount(0L)
                .totalRevenue(BigDecimal.ZERO)
                .totalCost(BigDecimal.ZERO)
                .totalProfit(BigDecimal.ZERO)
                .averageSalePrice(BigDecimal.ZERO)
                .newCustomersCount(newCustomersCount)
                .build();
        }

        Document totals = rows.get(0);
        return StatsMetricsResponse.builder()
            .totalProductsAdded(toLong(totals.get("totalProductsAdded")))
            .totalSalesCount(toLong(totals.get("totalSalesCount")))
            .totalRevenue(toBigDecimal(totals.get("totalRevenue")))
            .totalCost(toBigDecimal(totals.get("totalCost")))
            .totalProfit(toBigDecimal(totals.get("totalProfit")))
            .averageSalePrice(toBigDecimal(totals.get("averageSalePrice")))
            .newCustomersCount(newCustomersCount)
            .build();
    }

    private List<TopCustomerMetricResponse> aggregateTopCustomers(Instant from, Instant toExclusive, String customerId) {
        List<Document> pipeline = new ArrayList<>();

        Document match = productMatch(from, toExclusive, customerId);
        match.append("customerId", new Document("$ne", null));
        pipeline.add(new Document("$match", match));

        pipeline.add(new Document("$group", new Document("_id", "$customerId")
            .append("productCount", new Document("$sum", 1))
            .append("totalRevenue", new Document("$sum", numericFieldExpression("salePrice")))
            .append("totalProfit", new Document("$sum", productProfitExpression()))));

        pipeline.add(new Document("$lookup", new Document("from", "customers")
            .append("localField", "_id")
            .append("foreignField", "_id")
            .append("as", "customer")));

        pipeline.add(new Document("$unwind", new Document("path", "$customer").append("preserveNullAndEmptyArrays", true)));

        pipeline.add(new Document("$project", new Document("_id", 0)
            .append("customerId", new Document("$toString", "$_id"))
            .append("instagramName", "$customer.instagramName")
            .append("productCount", 1)
            .append("totalRevenue", 1)
            .append("totalProfit", 1)));

        List<Document> rows = mongoTemplate.getCollection("products").aggregate(pipeline).into(new ArrayList<>());

        return rows.stream()
            .map(row -> TopCustomerMetricResponse.builder()
                .customerId(row.getString("customerId"))
                .instagramName(row.getString("instagramName"))
                .productCount(toLong(row.get("productCount")))
                .totalRevenue(toBigDecimal(row.get("totalRevenue")))
                .totalProfit(toBigDecimal(row.get("totalProfit")))
                .build())
            .toList();
    }

    private List<TopCustomerMetricResponse> sortTopCustomers(List<TopCustomerMetricResponse> source, Comparator<TopCustomerMetricResponse> comparator) {
        return source.stream().sorted(comparator).limit(10).toList();
    }

    private List<SeriesPointResponse> aggregateProductSeries(Instant from, Instant toExclusive, String customerId, StatsRange range, Object sumExpression) {
        String unit = switch (range) {
            case WEEKLY -> "day";
            case MONTHLY -> "week";
            case YEARLY -> "month";
        };

        List<Document> pipeline = new ArrayList<>();
        pipeline.add(new Document("$match", productMatch(from, toExclusive, customerId)));
        pipeline.add(new Document("$group", new Document("_id", new Document("$dateTrunc", new Document("date", "$createdAt").append("unit", unit)))
            .append("value", new Document("$sum", sumExpression))));
        pipeline.add(new Document("$sort", new Document("_id", 1)));
        pipeline.add(new Document("$project", new Document("_id", 0)
            .append("period", new Document("$dateToString", new Document("date", "$_id").append("format", "%Y-%m-%d")))
            .append("value", 1)));

        List<Document> rows = mongoTemplate.getCollection("products").aggregate(pipeline).into(new ArrayList<>());

        return rows.stream()
            .map(row -> SeriesPointResponse.builder()
                .period(row.getString("period"))
                .value(toBigDecimal(row.get("value")))
                .build())
            .toList();
    }

    private List<SeriesPointResponse> aggregateCustomerSeries(Instant from, Instant toExclusive, String customerId, StatsRange range) {
        String unit = switch (range) {
            case WEEKLY -> "day";
            case MONTHLY -> "week";
            case YEARLY -> "month";
        };

        List<Document> pipeline = new ArrayList<>();
        Document match = new Document("createdAt", new Document("$gte", Date.from(from)).append("$lt", Date.from(toExclusive)));
        if (customerId != null && !customerId.isBlank()) {
            match.append("_id", new ObjectId(customerId));
        }

        pipeline.add(new Document("$match", match));
        pipeline.add(new Document("$group", new Document("_id", new Document("$dateTrunc", new Document("date", "$createdAt").append("unit", unit)))
            .append("value", new Document("$sum", 1))));
        pipeline.add(new Document("$sort", new Document("_id", 1)));
        pipeline.add(new Document("$project", new Document("_id", 0)
            .append("period", new Document("$dateToString", new Document("date", "$_id").append("format", "%Y-%m-%d")))
            .append("value", 1)));

        List<Document> rows = mongoTemplate.getCollection("customers").aggregate(pipeline).into(new ArrayList<>());

        return rows.stream()
            .map(row -> SeriesPointResponse.builder()
                .period(row.getString("period"))
                .value(toBigDecimal(row.get("value")))
                .build())
            .toList();
    }

    private long countNewCustomers(Instant from, Instant toExclusive, String customerId) {
        Query query = new Query(Criteria.where("createdAt").gte(Date.from(from)).lt(Date.from(toExclusive)));
        if (customerId != null && !customerId.isBlank()) {
            query.addCriteria(Criteria.where("_id").is(new ObjectId(customerId)));
        }
        return mongoTemplate.count(query, Customer.class);
    }

    private List<ProductResponse> findLatestProducts(String dateField, Instant from, Instant toExclusive, String customerId) {
        Query query = new Query(Criteria.where(dateField).gte(Date.from(from)).lt(Date.from(toExclusive)));
        if (customerId != null && !customerId.isBlank()) {
            query.addCriteria(Criteria.where("customerId").is(new ObjectId(customerId)));
        }
        query.with(Sort.by(Sort.Direction.DESC, dateField));
        query.with(PageRequest.of(0, 8));

        List<Product> products = mongoTemplate.find(query, Product.class);
        Set<String> customerIds = products.stream()
            .map(Product::getCustomerId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());

        Map<String, String> customerMap = new HashMap<>();
        if (!customerIds.isEmpty()) {
            customerRepository.findAllById(customerIds)
                .forEach(customer -> customerMap.put(customer.getId(), customer.getInstagramName()));
        }

        return products.stream()
            .map(product -> EntityMapper.toProductResponse(product, customerMap.get(product.getCustomerId())))
            .toList();
    }

    private Document productMatch(Instant from, Instant toExclusive, String customerId) {
        Document match = new Document("createdAt", new Document("$gte", Date.from(from)).append("$lt", Date.from(toExclusive)));

        if (customerId != null && !customerId.isBlank()) {
            if (!ObjectId.isValid(customerId)) {
                throw new BadRequestException("customerId must be a valid ObjectId");
            }
            match.append("customerId", new ObjectId(customerId));
        }

        return match;
    }

    private Document productProfitExpression() {
        return new Document("$subtract", List.of(numericFieldExpression("salePrice"), numericFieldExpression("costPrice")));
    }

    private Document numericFieldExpression(String fieldName) {
        return new Document("$convert", new Document("input", "$" + fieldName)
            .append("to", "double")
            .append("onError", 0)
            .append("onNull", 0));
    }

    private StatsMetricsResponse copyMetrics(StatsMetricsResponse metrics) {
        return StatsMetricsResponse.builder()
            .totalProductsAdded(metrics.getTotalProductsAdded())
            .totalSalesCount(metrics.getTotalSalesCount())
            .totalRevenue(metrics.getTotalRevenue())
            .totalCost(metrics.getTotalCost())
            .totalProfit(metrics.getTotalProfit())
            .averageSalePrice(metrics.getAverageSalePrice())
            .newCustomersCount(metrics.getNewCustomersCount())
            .build();
    }

    private Customer validateCustomer(String customerId) {
        if (!ObjectId.isValid(customerId)) {
            throw new BadRequestException("customerId must be a valid ObjectId");
        }

        return customerRepository.findById(customerId)
            .orElseThrow(() -> new NotFoundException("Customer not found with id: " + customerId));
    }

    private LocalDate defaultFrom(StatsRange range, LocalDate to) {
        return switch (range) {
            case WEEKLY -> to.minusDays(6);
            case MONTHLY -> to.minusDays(29);
            case YEARLY -> to.minusDays(364);
        };
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        if (value instanceof Decimal128 d128) {
            return d128.bigDecimalValue();
        }
        if (value instanceof Integer i) {
            return BigDecimal.valueOf(i.longValue());
        }
        if (value instanceof Long l) {
            return BigDecimal.valueOf(l);
        }
        if (value instanceof Double d) {
            return BigDecimal.valueOf(d);
        }
        if (value instanceof Number n) {
            return BigDecimal.valueOf(n.doubleValue());
        }
        return BigDecimal.ZERO;
    }

    private long toLong(Object value) {
        if (value == null) {
            return 0L;
        }
        if (value instanceof Number n) {
            return n.longValue();
        }
        return 0L;
    }
}
