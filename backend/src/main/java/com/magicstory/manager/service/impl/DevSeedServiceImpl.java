package com.magicstory.manager.service.impl;

import com.magicstory.manager.entity.Customer;
import com.magicstory.manager.entity.Product;
import com.magicstory.manager.entity.ProductStatus;
import com.magicstory.manager.repository.CustomerRepository;
import com.magicstory.manager.repository.ProductRepository;
import com.magicstory.manager.service.DevSeedService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class DevSeedServiceImpl implements DevSeedService {

    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;

    private static final String[] TITLES = {
        "Atomic Habits", "The Psychology of Money", "Deep Work", "Clean Code",
        "The Lean Startup", "Thinking Fast and Slow", "Rich Dad Poor Dad", "Sapiens",
        "The 48 Laws of Power", "Start With Why", "Hooked", "Zero to One"
    };

    private static final String[] IG_NAMES = {
        "booklover", "dailyreads", "mindsetreader", "financebooks", "bookcorner",
        "authorfan", "novelspot", "bizreader", "curiouspages", "booknest"
    };

    @Override
    public String seed(int customersCount, int productsCount, boolean clearExisting) {
        int safeCustomers = Math.max(1, Math.min(customersCount, 300));
        int safeProducts = Math.max(1, Math.min(productsCount, 3000));

        if (clearExisting) {
            productRepository.deleteAll();
            customerRepository.deleteAll();
        }

        Random random = new Random();
        List<Customer> customers = new ArrayList<>();

        for (int i = 0; i < safeCustomers; i++) {
            String suffix = String.format("%03d", i + 1);
            customers.add(Customer.builder()
                .instagramName("@" + IG_NAMES[random.nextInt(IG_NAMES.length)] + suffix)
                .whatsappNumber("+99450" + (1000000 + random.nextInt(8999999)))
                .description("Seeded customer " + (i + 1))
                .build());
        }

        List<Customer> savedCustomers = customerRepository.saveAll(customers);

        List<Product> products = new ArrayList<>();
        Instant now = Instant.now();

        for (int i = 0; i < safeProducts; i++) {
            Customer owner = random.nextDouble() < 0.85 ? savedCustomers.get(random.nextInt(savedCustomers.size())) : null;
            BigDecimal cost = BigDecimal.valueOf(5 + random.nextInt(30));
            BigDecimal sale = cost.add(BigDecimal.valueOf(2 + random.nextInt(20)));
            ProductStatus status = random.nextDouble() < 0.55 ? ProductStatus.SOLD : ProductStatus.PENDING;

            int daysBack = random.nextInt(365);
            Instant createdAt = now.minusSeconds(daysBack * 86400L);
            LocalDate soldAtDate = status == ProductStatus.SOLD ? LocalDate.now().minusDays(random.nextInt(365)) : null;

            products.add(Product.builder()
                .title(TITLES[random.nextInt(TITLES.length)] + " #" + (i + 1))
                .customerId(owner == null ? null : owner.getId())
                .status(status)
                .soldAt(soldAtDate == null ? null : soldAtDate.atStartOfDay(ZoneId.systemDefault()).toInstant())
                .costPrice(cost)
                .salePrice(sale)
                .profit(sale.subtract(cost))
                .currency("AZN")
                .createdAt(createdAt)
                .updatedAt(createdAt)
                .build());
        }

        productRepository.saveAll(products);

        return "Seeded " + savedCustomers.size() + " customers and " + products.size() + " products";
    }
}
