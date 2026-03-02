package com.magicstory.manager.dto;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerProductsTotalsResponse {
    private long totalProducts;
    private long soldProducts;
    private BigDecimal totalSalePrice;
    private BigDecimal totalCostPrice;
    private BigDecimal totalProfit;
}
