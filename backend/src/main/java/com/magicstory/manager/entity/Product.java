package com.magicstory.manager.entity;

import java.math.BigDecimal;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "products")
public class Product {

    @Id
    private String id;

    @Indexed
    private String title;

    @Field(targetType = FieldType.OBJECT_ID)
    @Indexed
    private String customerId;

    @Indexed
    private ProductStatus status;

    @Indexed
    private Instant soldAt;

    private BigDecimal costPrice;
    private BigDecimal salePrice;
    private BigDecimal profit;

    private String currency;

    @Field(targetType = FieldType.OBJECT_ID)
    private String coverFileId;

    private ProductCoverMeta coverMeta;

    @CreatedDate
    @Indexed
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;
}
