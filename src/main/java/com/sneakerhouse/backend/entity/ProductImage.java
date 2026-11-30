
package com.sneakerhouse.backend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;

import java.time.LocalDateTime;

@Entity
@Table(name = "product_images")
public class ProductImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    // Sản phẩm sở hữu ảnh
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    public Product product;

    // Đường dẫn ảnh sản phẩm
    @Column(name = "image_url", nullable = false, length = 600)
    public String imageUrl;

    // Màu tương ứng, null nếu ảnh dùng chung cho mọi màu
    @Nationalized
    @Column(name = "color", length = 50)
    public String color;

    // Thứ tự hiển thị ảnh
    @Column(name = "sort_order", nullable = false)
    public Integer sortOrder = 0;

    // Đánh dấu ảnh đại diện
@Column(name = "is_primary", nullable = false)
public Boolean primaryImage = false;

    // Thời gian tạo
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
