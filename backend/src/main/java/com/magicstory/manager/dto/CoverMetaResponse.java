package com.magicstory.manager.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CoverMetaResponse {
    private int width;
    private int height;
    private long sizeBytes;
    private String mimeType;
}
