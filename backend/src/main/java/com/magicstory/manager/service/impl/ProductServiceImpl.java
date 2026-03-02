package com.magicstory.manager.service.impl;

import com.magicstory.manager.dto.PagedResponse;
import com.magicstory.manager.dto.ProductRequest;
import com.magicstory.manager.dto.ProductResponse;
import com.magicstory.manager.entity.Customer;
import com.magicstory.manager.entity.Product;
import com.magicstory.manager.entity.ProductCoverMeta;
import com.magicstory.manager.entity.ProductStatus;
import com.magicstory.manager.exception.BadRequestException;
import com.magicstory.manager.exception.NotFoundException;
import com.magicstory.manager.repository.CustomerRepository;
import com.magicstory.manager.repository.ProductRepository;
import com.magicstory.manager.service.ProductService;
import com.magicstory.manager.util.EntityMapper;
import com.magicstory.manager.util.PageUtil;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import net.coobird.thumbnailator.Thumbnails;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private static final String FIXED_CURRENCY = "AZN";
    private static final String COVER_MIME_TYPE = "image/jpeg";
    private static final int MAX_COVER_WIDTH = 600;
    private static final int MIN_COVER_WIDTH = 220;
    private static final long TARGET_MAX_COVER_SIZE_BYTES = 120L * 1024L;
    private static final double[] JPEG_QUALITY_STEPS = {0.82, 0.74, 0.66, 0.58, 0.50, 0.42, 0.34, 0.26, 0.20};
    private static final double DOWNSCALE_FACTOR = 0.90;

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final MongoTemplate mongoTemplate;
    private final GridFsTemplate gridFsTemplate;

    @Override
    public PagedResponse<ProductResponse> getProducts(String search, ProductStatus status, String customerId, int page, int size, String sort) {
        Pageable pageable = PageUtil.buildPageable(page, size, sort);
        Query query = new Query();

        if (search != null && !search.isBlank()) {
            String regex = ".*" + Pattern.quote(search.trim()) + ".*";
            List<String> customerIds = mongoTemplate.find(
                    new Query(Criteria.where("instagramName").regex(regex, "i")),
                    Customer.class
                ).stream()
                .map(Customer::getId)
                .toList();

            Criteria titleCriteria = Criteria.where("title").regex(regex, "i");
            if (customerIds.isEmpty()) {
                query.addCriteria(titleCriteria);
            } else {
                query.addCriteria(new Criteria().orOperator(titleCriteria, Criteria.where("customerId").in(customerIds)));
            }
        }

        if (status != null) {
            query.addCriteria(Criteria.where("status").is(status));
        }

        if (customerId != null && !customerId.isBlank()) {
            validateObjectId(customerId, "customerId");
            query.addCriteria(Criteria.where("customerId").is(new ObjectId(customerId)));
        }

        long total = mongoTemplate.count(query, Product.class);
        query.with(pageable);

        List<Product> products = mongoTemplate.find(query, Product.class);
        List<ProductResponse> responses = mapProducts(products);

        Page<ProductResponse> pageResult = new PageImpl<>(responses, pageable, total);
        return PageUtil.toPagedResponse(pageResult);
    }

    @Override
    public ProductResponse createProduct(ProductRequest request) {
        Product product = Product.builder()
            .title(request.getTitle().trim())
            .customerId(normalizeCustomerId(request.getCustomerId()))
            .status(request.getStatus())
            .costPrice(request.getCostPrice())
            .salePrice(request.getSalePrice())
            .profit(calculateProfit(request.getSalePrice(), request.getCostPrice()))
            .currency(FIXED_CURRENCY)
            .build();

        Product saved = productRepository.save(product);
        return mapProduct(saved);
    }

    @Override
    public ProductResponse getProductById(String id) {
        return mapProduct(findProduct(id));
    }

    @Override
    public ProductResponse updateProduct(String id, ProductRequest request) {
        Product product = findProduct(id);

        product.setTitle(request.getTitle().trim());
        product.setCustomerId(normalizeCustomerId(request.getCustomerId()));
        product.setStatus(request.getStatus());
        product.setCostPrice(request.getCostPrice());
        product.setSalePrice(request.getSalePrice());
        product.setProfit(calculateProfit(request.getSalePrice(), request.getCostPrice()));
        product.setCurrency(FIXED_CURRENCY);

        Product saved = productRepository.save(product);
        return mapProduct(saved);
    }

    @Override
    public void deleteProduct(String id) {
        Product product = findProduct(id);
        deleteGridFsFile(product.getCoverFileId());
        productRepository.delete(product);
    }

    @Override
    public ProductResponse updateStatus(String id, ProductStatus status) {
        Product product = findProduct(id);
        product.setStatus(status);
        Product saved = productRepository.save(product);
        return mapProduct(saved);
    }

    @Override
    public ProductResponse updateSoldAt(String id, LocalDate soldAt) {
        Product product = findProduct(id);
        product.setSoldAt(EntityMapper.toInstant(soldAt));
        Product saved = productRepository.save(product);
        return mapProduct(saved);
    }

    @Override
    public ProductResponse uploadCover(String id, MultipartFile file) {
        Product product = findProduct(id);
        validateImageFile(file);

        try {
            CompressedImageResult compressed = compressImage(file);

            deleteGridFsFile(product.getCoverFileId());

            String fileName = "product-" + product.getId() + "-cover.jpg";
            Document metadata = new Document("productId", product.getId())
                .append("mimeType", COVER_MIME_TYPE)
                .append("width", compressed.width())
                .append("height", compressed.height())
                .append("sizeBytes", compressed.sizeBytes())
                .append("normalized", true);

            ObjectId fileId = gridFsTemplate.store(
                new ByteArrayInputStream(compressed.bytes()),
                fileName,
                COVER_MIME_TYPE,
                metadata
            );

            product.setCoverFileId(fileId.toHexString());
            product.setCoverMeta(ProductCoverMeta.builder()
                .width(compressed.width())
                .height(compressed.height())
                .sizeBytes(compressed.sizeBytes())
                .mimeType(COVER_MIME_TYPE)
                .build());
            Product saved = productRepository.save(product);
            return mapProduct(saved);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to process image upload");
        }
    }

    private CompressedImageResult compressImage(MultipartFile file) throws IOException {
        BufferedImage input = javax.imageio.ImageIO.read(file.getInputStream());
        if (input == null) {
            throw new BadRequestException("Unsupported image file");
        }

        BufferedImage baseRgb = toRgbImage(input);
        int width = Math.min(baseRgb.getWidth(), MAX_COVER_WIDTH);
        CompressedImageResult bestResult = null;

        while (true) {
            BufferedImage resized = resizeToWidth(baseRgb, width);
            int outputWidth = resized.getWidth();
            int outputHeight = resized.getHeight();

            for (double quality : JPEG_QUALITY_STEPS) {
                byte[] bytes = encodeJpeg(resized, quality);
                CompressedImageResult candidate = new CompressedImageResult(bytes, outputWidth, outputHeight);

                if (bestResult == null || candidate.sizeBytes() < bestResult.sizeBytes()) {
                    bestResult = candidate;
                }

                if (candidate.sizeBytes() <= TARGET_MAX_COVER_SIZE_BYTES) {
                    return candidate;
                }
            }

            if (width <= MIN_COVER_WIDTH) {
                break;
            }

            int nextWidth = Math.max(MIN_COVER_WIDTH, (int) Math.floor(width * DOWNSCALE_FACTOR));
            if (nextWidth == width) {
                break;
            }
            width = nextWidth;
        }

        if (bestResult == null) {
            throw new BadRequestException("Failed to compress image");
        }

        return bestResult;
    }

    private BufferedImage resizeToWidth(BufferedImage image, int width) throws IOException {
        int height = Math.max(1, (int) Math.round((double) image.getHeight() * width / image.getWidth()));
        return Thumbnails.of(image)
            .size(width, height)
            .keepAspectRatio(true)
            .imageType(BufferedImage.TYPE_INT_RGB)
            .asBufferedImage();
    }

    private byte[] encodeJpeg(BufferedImage image, double quality) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Thumbnails.of(image)
            .scale(1.0)
            .imageType(BufferedImage.TYPE_INT_RGB)
            .outputFormat("jpg")
            .outputQuality(quality)
            .toOutputStream(output);
        return output.toByteArray();
    }

    private BufferedImage toRgbImage(BufferedImage source) {
        if (source.getType() == BufferedImage.TYPE_INT_RGB) {
            return source;
        }

        BufferedImage rgb = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = rgb.createGraphics();
        graphics.setColor(Color.WHITE);
        graphics.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
        graphics.drawImage(source, 0, 0, null);
        graphics.dispose();
        return rgb;
    }

    private void validateImageFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is required");
        }

        String contentType = file.getContentType();
        if (contentType == null) {
            throw new BadRequestException("Invalid image type");
        }

        if (!Set.of("image/jpeg", "image/jpg", "image/png", "image/webp").contains(contentType.toLowerCase())) {
            throw new BadRequestException("Only jpg, png, webp files are allowed");
        }
    }

    private Product findProduct(String id) {
        return productRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Product not found with id: " + id));
    }

    private String normalizeCustomerId(String customerId) {
        if (customerId == null || customerId.isBlank()) {
            return null;
        }

        validateObjectId(customerId, "customerId");
        customerRepository.findById(customerId)
            .orElseThrow(() -> new NotFoundException("Customer not found with id: " + customerId));

        return customerId;
    }

    private void validateObjectId(String value, String fieldName) {
        if (!ObjectId.isValid(value)) {
            throw new BadRequestException(fieldName + " must be a valid ObjectId");
        }
    }

    private BigDecimal calculateProfit(BigDecimal salePrice, BigDecimal costPrice) {
        return salePrice.subtract(costPrice);
    }

    private ProductResponse mapProduct(Product product) {
        String customerInstagram = null;
        if (product.getCustomerId() != null) {
            customerInstagram = customerRepository.findById(product.getCustomerId())
                .map(Customer::getInstagramName)
                .orElse(null);
        }
        return EntityMapper.toProductResponse(product, customerInstagram);
    }

    private List<ProductResponse> mapProducts(List<Product> products) {
        Set<String> customerIds = products.stream()
            .map(Product::getCustomerId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());

        Map<String, String> customerMap = new HashMap<>();
        if (!customerIds.isEmpty()) {
            customerRepository.findAllById(customerIds)
                .forEach(customer -> customerMap.put(customer.getId(), customer.getInstagramName()));
        }

        return products.stream()
            .map(product -> EntityMapper.toProductResponse(product, customerMap.get(product.getCustomerId())))
            .toList();
    }

    private void deleteGridFsFile(String fileId) {
        if (fileId == null || fileId.isBlank()) {
            return;
        }

        if (!ObjectId.isValid(fileId)) {
            return;
        }

        gridFsTemplate.delete(new Query(Criteria.where("_id").is(new ObjectId(fileId))));
    }

    private record CompressedImageResult(byte[] bytes, int width, int height) {
        private long sizeBytes() {
            return bytes.length;
        }
    }
}
