package com.magicstory.manager.service;

import com.magicstory.manager.dto.CustomerStatsResponse;
import com.magicstory.manager.dto.StatsOverviewResponse;
import com.magicstory.manager.dto.StatsRange;
import java.time.LocalDate;

public interface StatsService {
    StatsOverviewResponse getOverview(StatsRange range, LocalDate from, LocalDate to, String customerId);
    CustomerStatsResponse getCustomerStats(String customerId, LocalDate from, LocalDate to);
}
