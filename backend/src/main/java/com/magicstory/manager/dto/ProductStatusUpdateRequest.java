package com.magicstory.manager.dto;

import com.magicstory.manager.entity.ProductStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProductStatusUpdateRequest {

    @NotNull(message = "status is required")
    private ProductStatus status;
}
