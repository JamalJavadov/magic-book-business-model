package com.magicstory.manager.dto;

import com.magicstory.manager.entity.ProductStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProductResponse {
    private String id;
    private String title;
    private String customerId;
    private String customerInstagramName;
    private ProductStatus status;
    private LocalDate soldAt;
    private Instant createdAt;
    private Instant updatedAt;
    private String currency;
    private BigDecimal costPrice;
    private BigDecimal salePrice;
    private BigDecimal profit;
    private String coverFileId;
    private CoverMetaResponse coverMeta;
    private String coverUrl;
}
