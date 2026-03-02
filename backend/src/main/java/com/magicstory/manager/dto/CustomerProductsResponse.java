package com.magicstory.manager.dto;

import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerProductsResponse {
    private CustomerResponse customer;
    private List<ProductResponse> products;
    private CustomerProductsTotalsResponse totals;
}
