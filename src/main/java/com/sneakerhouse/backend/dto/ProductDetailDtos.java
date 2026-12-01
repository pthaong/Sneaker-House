
package com.sneakerhouse.backend.dto;

import com.sneakerhouse.backend.entity.Brand;
import com.sneakerhouse.backend.entity.Category;
import com.sneakerhouse.backend.entity.Product;
import com.sneakerhouse.backend.entity.ProductImage;
import com.sneakerhouse.backend.entity.ProductVariant;

import org.hibernate.Hibernate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

public final class ProductDetailDtos {

    private ProductDetailDtos() {}

    // Biến thể size - màu - tồn kho
    public record VariantResponse(
            Long id,
            String size,
            String color,
            Integer stockQuantity,
            Boolean available
    ) {
        public static VariantResponse from(ProductVariant variant) {

            int stock = variant.stockQuantity == null
                    ? 0
                    : Math.max(0, variant.stockQuantity);

            return new VariantResponse(
                    variant.id,
                    variant.size,
                    variant.color,
                    stock,
                    stock > 0
            );
        }
    }

    // Ảnh sản phẩm và màu sắc tương ứng
    public record ImageResponse(
            Long id,
            String imageUrl,
            String color,
            Integer sortOrder,
            Boolean primaryImage
    ) {
        public static ImageResponse from(ProductImage image) {
            return new ImageResponse(
                    image.id,
                    image.imageUrl,
                    image.color,
                    image.sortOrder,
                    image.primaryImage
            );
        }
    }

    // Dữ liệu đầy đủ trả về cho Product Detail
    public record ProductDetailResponse(
            Long id,
            String name,
            String sku,
            String slug,
            String description,
            List<String> images,
            Long categoryId,
            String categoryName,
            Long brandId,
            String brandName,
            BigDecimal originalPrice,
            BigDecimal salePrice,
            BigDecimal discountPercent,
            Integer stockQuantity,
            List<String> sizes,
            List<String> colors,
            List<VariantResponse> variants,
            Integer soldCount,
            Boolean featured,
            List<ImageResponse> imageDetails
    ) {

        public static ProductDetailResponse from(
                Product product,
                List<ProductVariant> variants,
                List<ProductImage> productImages
        ) {

            List<ProductVariant> activeVariants =
                    variants == null ? List.of() : variants;

            // 1. Tính giá bán và phần trăm giảm giá
            BigDecimal sellingPrice =
                    product.salePrice != null
                            ? product.salePrice
                            : product.originalPrice;

            BigDecimal discount = BigDecimal.ZERO;

            if (product.originalPrice != null
                    && product.originalPrice.compareTo(BigDecimal.ZERO) > 0
                    && sellingPrice != null
                    && sellingPrice.compareTo(product.originalPrice) < 0) {

                discount = product.originalPrice
                        .subtract(sellingPrice)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(
                                product.originalPrice,
                                2,
                                RoundingMode.HALF_UP
                        );
            }

            // 2. Lấy danh sách ảnh từ bảng product_images
            List<ImageResponse> imageDetails =
                    productImages == null
                            ? List.of()
                            : productImages.stream()
                                    .filter(Objects::nonNull)
                                    .filter(image ->
                                            image.imageUrl != null
                                            && !image.imageUrl.isBlank()
                                    )
                                    .map(ImageResponse::from)
                                    .toList();

            // Dự phòng cho sản phẩm cũ chỉ có một ảnh
            if (imageDetails.isEmpty()
                    && product.imageUrl != null
                    && !product.imageUrl.isBlank()) {

                imageDetails = List.of(
                        new ImageResponse(
                                null,
                                product.imageUrl,
                                null,
                                0,
                                true
                        )
                );
            }

            // Giữ danh sách images cho Frontend
            List<String> images = imageDetails.stream()
                    .map(ImageResponse::imageUrl)
                    .distinct()
                    .toList();

            // 3. Tính tồn kho theo biến thể
            int totalVariantStock = activeVariants.stream()
                    .mapToInt(variant ->
                            variant.stockQuantity == null
                                    ? 0
                                    : Math.max(0, variant.stockQuantity)
                    )
                    .sum();

            // 4. Lấy size
            List<String> sizes = activeVariants.isEmpty()
                    ? splitValues(product.sizes)
                    : activeVariants.stream()
                            .map(variant -> variant.size)
                            .filter(Objects::nonNull)
                            .map(String::trim)
                            .filter(size -> !size.isBlank())
                            .distinct()
                            .toList();

            // 5. Lấy màu sắc
            List<String> colors = activeVariants.isEmpty()
                    ? splitValues(product.colors)
                    : activeVariants.stream()
                            .map(variant -> variant.color)
                            .filter(Objects::nonNull)
                            .map(String::trim)
                            .filter(color -> !color.isBlank())
                            .distinct()
                            .toList();

            // 6. Khởi tạo Hibernate LAZY proxy
            Category category = product.category == null
                    ? null
                    : Hibernate.unproxy(
                            product.category,
                            Category.class
                    );

            Brand brand = product.brand == null
                    ? null
                    : Hibernate.unproxy(
                            product.brand,
                            Brand.class
                    );

            // 7. Chuyển dữ liệu thành JSON Response
            return new ProductDetailResponse(
                    product.id,
                    product.name,
                    product.sku,

                    // Product trong branch leader chưa có slug.
                    // Giữ trường này trong DTO để mở rộng sau.
                    null,

                    product.description,
                    images,

                    category == null ? null : category.id,
                    category == null ? null : category.getName(),

                    brand == null ? null : brand.id,
                    brand == null ? null : brand.getName(),

                    product.originalPrice,
                    sellingPrice,
                    discount,

                    activeVariants.isEmpty()
                            ? product.stockQuantity
                            : totalVariantStock,

                    sizes,
                    colors,

                    activeVariants.stream()
                            .map(VariantResponse::from)
                            .toList(),

                    product.soldCount,
                    product.featured,
                    imageDetails
            );
        }

        private static List<String> splitValues(String value) {

            if (value == null || value.isBlank()) {
                return List.of();
            }

            return Arrays.stream(value.split(","))
                    .map(String::trim)
                    .filter(item -> !item.isBlank())
                    .distinct()
                    .toList();
        }
    }
}
