package com.magicstory.manager.repository;

import com.magicstory.manager.entity.Product;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProductRepository extends MongoRepository<Product, String> {
    List<Product> findByCustomerId(String customerId);
}
