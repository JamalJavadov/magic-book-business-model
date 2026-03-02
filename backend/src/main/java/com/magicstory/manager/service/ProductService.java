package com.magicstory.manager.service;

import com.magicstory.manager.dto.PagedResponse;
import com.magicstory.manager.dto.ProductRequest;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.entity.ProductStatus;
import java.time.LocalDate;
import org.springframework.web.multipart.MultipartFile;

public interface ProductService {
    PagedResponse<ProductResponse> getProducts(String search, ProductStatus status, String customerId, int page, int size, String sort);
    ProductResponse createProduct(ProductRequest request);
    ProductResponse getProductById(String id);
    ProductResponse updateProduct(String id, ProductRequest request);
    void deleteProduct(String id);
    ProductResponse updateStatus(String id, ProductStatus status);
    ProductResponse updateSoldAt(String id, LocalDate soldAt);
    ProductResponse uploadCover(String id, MultipartFile file);
}
