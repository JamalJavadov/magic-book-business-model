package com.magicstory.manager.dto;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TopCustomerMetricResponse {
    private String customerId;
    private String instagramName;
    private long productCount;
    private BigDecimal totalRevenue;
    private BigDecimal totalProfit;
}
