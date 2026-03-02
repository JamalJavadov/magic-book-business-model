package com.magicstory.manager.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CustomerRequest {

    @NotBlank(message = "instagramName is required")
    @Size(min = 2, max = 120, message = "instagramName must be between 2 and 120 chars")
    private String instagramName;

    @NotBlank(message = "whatsappNumber is required")
    private String whatsappNumber;

    @Size(max = 2000, message = "description must be at most 2000 chars")
    private String description;
}
