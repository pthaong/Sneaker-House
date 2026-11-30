
package com.sneakerhouse.backend.repository;

import com.sneakerhouse.backend.entity.Product;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ProductRepository
        extends JpaRepository<Product, Long>,
                JpaSpecificationExecutor<Product> {

    // =========================================
    // TRANG CHỦ - GIỮ NGUYÊN CHỨC NĂNG
    // =========================================

    // Sản phẩm nổi bật
    List<Product>
    findTop8ByActiveTrueAndFeaturedTrueOrderByCreatedAtDesc();

    // Sản phẩm mới về
    List<Product>
    findTop8ByActiveTrueOrderByCreatedAtDesc();

    // Sản phẩm bán chạy
    List<Product>
    findTop8ByActiveTrueOrderBySoldCountDesc();

    // Flash Sale còn hạn, còn hàng và có giá giảm hợp lệ
    @Query("""
        SELECT p
        FROM Product p
        WHERE p.active = true
          AND p.flashSaleEnd > :now
          AND p.stockQuantity > 0
          AND p.salePrice IS NOT NULL
          AND p.salePrice < p.originalPrice
        ORDER BY p.flashSaleEnd ASC
        """)
    List<Product>
    findByActiveTrueAndFlashSaleEndAfterOrderByFlashSaleEndAsc(
            @Param("now") LocalDateTime now
    );

    // =========================================
    // PRODUCT DETAIL - LEADER
    // =========================================

    // Lấy sản phẩm đang hoạt động theo ID
    Optional<Product> findByIdAndActiveTrue(Long id);

    // Lấy tối đa 8 sản phẩm liên quan cùng danh mục,
    // loại trừ sản phẩm hiện tại, ưu tiên bán chạy
    List<Product>
    findTop8ByCategory_IdAndActiveTrueAndIdNotOrderBySoldCountDesc(
            Long categoryId,
            Long excludedProductId
    );
}
