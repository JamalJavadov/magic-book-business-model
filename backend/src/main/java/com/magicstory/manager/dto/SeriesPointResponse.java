package com.magicstory.manager.dto;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SeriesPointResponse {
    private String period;
    private BigDecimal value;
}
