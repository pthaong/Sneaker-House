
package com.sneakerhouse.backend.repository;

import com.sneakerhouse.backend.entity.ProductImage;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductImageRepository
        extends JpaRepository<ProductImage, Long> {

    // Lấy bộ ảnh của sản phẩm theo thứ tự hiển thị.
    List<ProductImage> findByProduct_IdOrderBySortOrderAscIdAsc(
            Long productId
    );
}
