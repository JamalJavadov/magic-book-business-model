package com.magicstory.manager.service.impl;

import com.magicstory.manager.dto.CustomerProductsResponse;
import com.magicstory.manager.dto.CustomerProductsTotalsResponse;
import com.magicstory.manager.dto.CustomerRequest;
import com.magicstory.manager.dto.CustomerResponse;
import com.magicstory.manager.dto.PagedResponse;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.entity.Customer;
import com.magicstory.manager.entity.Product;
import com.magicstory.manager.entity.ProductStatus;
import com.magicstory.manager.exception.NotFoundException;
import com.magicstory.manager.repository.CustomerRepository;
import com.magicstory.manager.repository.ProductRepository;
import com.magicstory.manager.service.CustomerService;
import com.magicstory.manager.util.EntityMapper;
import com.magicstory.manager.util.PageUtil;
import com.magicstory.manager.util.PhoneNumberUtil;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;

    @Override
    public PagedResponse<CustomerResponse> getCustomers(String search, int page, int size, String sort) {
        Pageable pageable = PageUtil.buildPageable(page, size, sort);
        Query query = new Query();

        if (search != null && !search.isBlank()) {
            String regex = ".*" + Pattern.quote(search.trim()) + ".*";
            query.addCriteria(new Criteria().orOperator(
                Criteria.where("instagramName").regex(regex, "i"),
                Criteria.where("whatsappNumber").regex(regex, "i")
            ));
        }

        long total = mongoTemplate.count(query, Customer.class);
        query.with(pageable);

        List<CustomerResponse> content = mongoTemplate.find(query, Customer.class).stream()
            .map(EntityMapper::toCustomerResponse)
            .toList();

        Page<CustomerResponse> pageResult = new PageImpl<>(content, pageable, total);
        return PageUtil.toPagedResponse(pageResult);
    }

    @Override
    public CustomerResponse createCustomer(CustomerRequest request) {
        Customer customer = Customer.builder()
            .instagramName(request.getInstagramName().trim())
            .whatsappNumber(PhoneNumberUtil.normalizeAzerbaijanWhatsapp(request.getWhatsappNumber()))
            .description(request.getDescription())
            .build();

        return EntityMapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Override
    public CustomerResponse getCustomerById(String id) {
        return EntityMapper.toCustomerResponse(findCustomer(id));
    }

    @Override
    public CustomerResponse updateCustomer(String id, CustomerRequest request) {
        Customer customer = findCustomer(id);
        customer.setInstagramName(request.getInstagramName().trim());
        customer.setWhatsappNumber(PhoneNumberUtil.normalizeAzerbaijanWhatsapp(request.getWhatsappNumber()));
        customer.setDescription(request.getDescription());
        return EntityMapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Override
    public void deleteCustomer(String id) {
        Customer customer = findCustomer(id);
        customerRepository.delete(customer);

        Query query = new Query(Criteria.where("customerId").is(id));
        Update update = new Update().unset("customerId");
        mongoTemplate.updateMulti(query, update, Product.class);
    }

    @Override
    public CustomerProductsResponse getCustomerProducts(String id) {
        Customer customer = findCustomer(id);
        List<Product> products = productRepository.findByCustomerId(id);
        products.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));

        Map<String, String> customerMap = Map.of(customer.getId(), customer.getInstagramName());

        List<ProductResponse> mappedProducts = products.stream()
            .map(product -> EntityMapper.toProductResponse(product, customerMap.get(product.getCustomerId())))
            .toList();

        BigDecimal totalSale = products.stream()
            .map(Product::getSalePrice)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCost = products.stream()
            .map(Product::getCostPrice)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalProfit = products.stream()
            .map(Product::getProfit)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        long soldCount = products.stream().filter(p -> p.getStatus() == ProductStatus.SOLD).count();

        return CustomerProductsResponse.builder()
            .customer(EntityMapper.toCustomerResponse(customer))
            .products(mappedProducts)
            .totals(CustomerProductsTotalsResponse.builder()
                .totalProducts(products.size())
                .soldProducts(soldCount)
                .totalSalePrice(totalSale)
                .totalCostPrice(totalCost)
                .totalProfit(totalProfit)
                .build())
            .build();
    }

    private Customer findCustomer(String id) {
        return customerRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Customer not found with id: " + id));
    }
}
