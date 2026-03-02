package com.magicstory.manager.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductCoverMeta {
    private int width;
    private int height;
    private long sizeBytes;
    private String mimeType;
}
