package com.magicstory.manager.dto;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsMetricsResponse {
    private long totalProductsAdded;
    private long totalSalesCount;
    private BigDecimal totalRevenue;
    private BigDecimal totalCost;
    private BigDecimal totalProfit;
    private BigDecimal averageSalePrice;
    private long newCustomersCount;
}
