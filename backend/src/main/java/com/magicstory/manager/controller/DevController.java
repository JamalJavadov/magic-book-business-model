package com.magicstory.manager.controller;

import com.magicstory.manager.service.DevSeedService;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dev")
@RequiredArgsConstructor
public class DevController {

    private final DevSeedService devSeedService;

    @PostMapping("/seed")
    public Map<String, String> seedData(
        @RequestParam(defaultValue = "15") int customers,
        @RequestParam(defaultValue = "80") int products,
        @RequestParam(defaultValue = "false") boolean clearExisting
    ) {
        String message = devSeedService.seed(customers, products, clearExisting);
        return Map.of("message", message);
    }
}
