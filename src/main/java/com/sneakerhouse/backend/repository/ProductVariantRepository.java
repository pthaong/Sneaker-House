
package com.sneakerhouse.backend.repository;

import com.sneakerhouse.backend.entity.ProductVariant;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductVariantRepository
        extends JpaRepository<ProductVariant, Long> {

    // Lấy các biến thể đang hoạt động của một sản phẩm.
    List<ProductVariant> findByProduct_IdAndActiveTrue(
            Long productId
    );
}
