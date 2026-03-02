package com.magicstory.manager.dto;

import java.time.Instant;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerResponse {
    private String id;
    private String instagramName;
    private String whatsappNumber;
    private String description;
    private Instant createdAt;
    private Instant updatedAt;
}
