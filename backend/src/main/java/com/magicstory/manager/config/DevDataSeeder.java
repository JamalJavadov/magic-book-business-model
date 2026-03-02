package com.magicstory.manager.config;

import com.magicstory.manager.service.DevSeedService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("dev")
@RequiredArgsConstructor
public class DevDataSeeder {

    private final DevSeedService devSeedService;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Bean
    public CommandLineRunner seedDevData() {
        return args -> {
            if (seedEnabled) {
                devSeedService.seed(10, 45, false);
            }
        };
    }
}
