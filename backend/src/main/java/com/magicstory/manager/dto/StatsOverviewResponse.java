package com.magicstory.manager.dto;

import java.time.Instant;
import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsOverviewResponse {
    private StatsRange range;
    private Instant from;
    private Instant to;
    private String customerId;

    private StatsMetricsResponse allProducts;
    private StatsMetricsResponse soldOnly;

    private List<TopCustomerMetricResponse> topCustomersByProductCount;
    private List<TopCustomerMetricResponse> topCustomersByRevenue;
    private List<TopCustomerMetricResponse> topCustomersByProfit;

    private List<SeriesPointResponse> revenueOverTime;
    private List<SeriesPointResponse> profitOverTime;
    private List<SeriesPointResponse> newCustomersOverTime;
    private List<SeriesPointResponse> productsAddedOverTime;

    private List<ProductResponse> latestAddedProducts;
    private List<ProductResponse> latestUpdatedProducts;
}
