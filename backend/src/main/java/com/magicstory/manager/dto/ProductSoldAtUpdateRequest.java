package com.magicstory.manager.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import lombok.Data;

@Data
public class ProductSoldAtUpdateRequest {

    @NotNull(message = "soldAt is required")
    private LocalDate soldAt;
}
