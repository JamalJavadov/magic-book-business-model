package com.magicstory.manager.controller;

import com.magicstory.manager.dto.PagedResponse;
import com.magicstory.manager.dto.ProductRequest;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.dto.ProductSoldAtUpdateRequest;
import com.magicstory.manager.dto.ProductStatusUpdateRequest;
import com.magicstory.manager.entity.ProductStatus;
import com.magicstory.manager.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public PagedResponse<ProductResponse> getProducts(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) ProductStatus status,
        @RequestParam(required = false) String customerId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "createdAt,desc") String sort
    ) {
        return productService.getProducts(search, status, customerId, page, size, sort);
    }

    @PostMapping
    public ProductResponse createProduct(@Valid @RequestBody ProductRequest request) {
        return productService.createProduct(request);
    }

    @GetMapping("/{id}")
    public ProductResponse getProductById(@PathVariable String id) {
        return productService.getProductById(id);
    }

    @PutMapping("/{id}")
    public ProductResponse updateProduct(@PathVariable String id, @Valid @RequestBody ProductRequest request) {
        return productService.updateProduct(id, request);
    }

    @DeleteMapping("/{id}")
    public void deleteProduct(@PathVariable String id) {
        productService.deleteProduct(id);
    }

    @PatchMapping("/{id}/status")
    public ProductResponse updateStatus(@PathVariable String id, @Valid @RequestBody ProductStatusUpdateRequest request) {
        return productService.updateStatus(id, request.getStatus());
    }

    @PatchMapping("/{id}/soldAt")
    public ProductResponse updateSoldAt(@PathVariable String id, @Valid @RequestBody ProductSoldAtUpdateRequest request) {
        return productService.updateSoldAt(id, request.getSoldAt());
    }

    @PostMapping(value = "/{id}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductResponse uploadCover(@PathVariable String id, @RequestPart("file") MultipartFile file) {
        return productService.uploadCover(id, file);
    }
}
