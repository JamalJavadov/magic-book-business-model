package com.magicstory.manager.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerStatsResponse {
    private CustomerResponse customer;
    private StatsOverviewResponse overview;
}
