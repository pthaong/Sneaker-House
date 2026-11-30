
package com.sneakerhouse.backend.service;

import com.sneakerhouse.backend.dto.ProductDetailDtos.ProductDetailResponse;
import com.sneakerhouse.backend.entity.Category;
import com.sneakerhouse.backend.entity.Product;
import com.sneakerhouse.backend.repository.ProductImageRepository;
import com.sneakerhouse.backend.repository.ProductRepository;
import com.sneakerhouse.backend.repository.ProductVariantRepository;

import org.hibernate.Hibernate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class ProductDetailService {

    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final ProductImageRepository images;

    public ProductDetailService(
            ProductRepository products,
            ProductVariantRepository variants,
            ProductImageRepository images
    ) {
        this.products = products;
        this.variants = variants;
        this.images = images;
    }

    // =========================================
    // 1. XEM CHI TIẾT SẢN PHẨM
    // =========================================

    public ProductDetailResponse getById(Long productId) {

        Product product = findActiveProduct(productId);

        return toResponse(product);
    }

    // =========================================
    // 2. LẤY SẢN PHẨM LIÊN QUAN
    // =========================================

    public List<ProductDetailResponse> getRelated(
            Long productId
    ) {

        Product current = findActiveProduct(productId);

        if (current.category == null) {
            return List.of();
        }

        // Khởi tạo Hibernate LAZY proxy trước khi đọc ID.
        Category category = Hibernate.unproxy(
                current.category,
                Category.class
        );

        return products
                .findTop8ByCategory_IdAndActiveTrueAndIdNotOrderBySoldCountDesc(
                        category.id,
                        current.id
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // =========================================
    // 3. CHỈ LẤY SẢN PHẨM ĐANG HOẠT ĐỘNG
    // =========================================

    private Product findActiveProduct(Long productId) {

        if (productId == null || productId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy sản phẩm"
            );
        }

        return products.findByIdAndActiveTrue(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy sản phẩm"
                ));
    }

    // =========================================
    // 4. CHUYỂN ENTITY THÀNH DTO
    // =========================================

    private ProductDetailResponse toResponse(Product product) {

        return ProductDetailResponse.from(
                product,
                variants.findByProduct_IdAndActiveTrue(
                        product.id
                ),
                images.findByProduct_IdOrderBySortOrderAscIdAsc(
                        product.id
                )
        );
    }
}
