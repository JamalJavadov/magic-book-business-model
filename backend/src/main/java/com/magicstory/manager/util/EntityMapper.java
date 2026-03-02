package com.magicstory.manager.util;

import com.magicstory.manager.dto.CoverMetaResponse;
import com.magicstory.manager.dto.CustomerResponse;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.entity.Customer;
import com.magicstory.manager.entity.Product;
import com.magicstory.manager.entity.ProductCoverMeta;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

public final class EntityMapper {

    private EntityMapper() {
    }

    public static CustomerResponse toCustomerResponse(Customer customer) {
        return CustomerResponse.builder()
            .id(customer.getId())
            .instagramName(customer.getInstagramName())
            .whatsappNumber(customer.getWhatsappNumber())
            .description(customer.getDescription())
            .createdAt(customer.getCreatedAt())
            .updatedAt(customer.getUpdatedAt())
            .build();
    }

    public static ProductResponse toProductResponse(Product product, String customerInstagramName) {
        return ProductResponse.builder()
            .id(product.getId())
            .title(product.getTitle())
            .customerId(product.getCustomerId())
            .customerInstagramName(customerInstagramName)
            .status(product.getStatus())
            .soldAt(toLocalDate(product.getSoldAt()))
            .createdAt(product.getCreatedAt())
            .updatedAt(product.getUpdatedAt())
            .currency(product.getCurrency())
            .costPrice(product.getCostPrice())
            .salePrice(product.getSalePrice())
            .profit(product.getProfit())
            .coverFileId(product.getCoverFileId())
            .coverMeta(toCoverMetaResponse(product.getCoverMeta()))
            .coverUrl(product.getCoverFileId() == null ? null : "/api/files/" + product.getCoverFileId())
            .build();
    }

    private static CoverMetaResponse toCoverMetaResponse(ProductCoverMeta coverMeta) {
        if (coverMeta == null) {
            return null;
        }

        return CoverMetaResponse.builder()
            .width(coverMeta.getWidth())
            .height(coverMeta.getHeight())
            .sizeBytes(coverMeta.getSizeBytes())
            .mimeType(coverMeta.getMimeType())
            .build();
    }

    public static Instant toInstant(LocalDate localDate) {
        if (localDate == null) {
            return null;
        }
        return localDate.atStartOfDay(ZoneId.systemDefault()).toInstant();
    }

    public static LocalDate toLocalDate(Instant instant) {
        if (instant == null) {
            return null;
        }
        return instant.atZone(ZoneId.systemDefault()).toLocalDate();
    }
}
