
package com.sneakerhouse.backend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;

import java.time.LocalDateTime;

@Entity
@Table(name = "product_variants")
public class ProductVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Sản phẩm sở hữu biến thể này
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    public Product product;

    // Kích thước giày
    @Nationalized
    @Column(nullable = false, length = 30)
    public String size;

    // Màu sắc - hỗ trợ tiếng Việt
    @Nationalized
    @Column(nullable = false, length = 50)
    public String color;

    // Tồn kho riêng cho từng size và màu
    @Column(name = "stock_quantity", nullable = false)
    public Integer stockQuantity = 0;

    // Trạng thái biến thể
    @Column(nullable = false)
    public Boolean active = true;

    // Thời gian tạo
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    // Thời gian cập nhật
    @Column(name = "updated_at")
    public LocalDateTime updatedAt;

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
