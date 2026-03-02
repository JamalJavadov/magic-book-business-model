package com.magicstory.manager.controller;

import com.magicstory.manager.dto.CustomerStatsResponse;
import com.magicstory.manager.dto.StatsOverviewResponse;
import com.magicstory.manager.dto.StatsRange;
import com.magicstory.manager.exception.BadRequestException;
import com.magicstory.manager.service.StatsService;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping("/overview")
    public StatsOverviewResponse getOverview(
        @RequestParam(defaultValue = "weekly") String range,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(required = false) String customerId
    ) {
        try {
            StatsRange parsedRange = StatsRange.valueOf(range.toUpperCase());
            return statsService.getOverview(parsedRange, from, to, customerId);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid range. Allowed: weekly, monthly, yearly");
        }
    }

    @GetMapping("/customer/{customerId}")
    public CustomerStatsResponse getCustomerStats(
        @PathVariable String customerId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return statsService.getCustomerStats(customerId, from, to);
    }
}
