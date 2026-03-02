package com.magicstory.manager.dto;

import com.magicstory.manager.entity.ProductStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import lombok.Data;

@Data
public class ProductRequest {

    @NotBlank(message = "title is required")
    @Size(max = 255, message = "title must be at most 255 chars")
    private String title;

    private String customerId;

    @NotNull(message = "status is required")
    private ProductStatus status;

    @NotNull(message = "costPrice is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "costPrice must be >= 0")
    private BigDecimal costPrice;

    @NotNull(message = "salePrice is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "salePrice must be >= 0")
    private BigDecimal salePrice;
}
