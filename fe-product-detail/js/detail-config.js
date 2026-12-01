
/**
 * Sneaker House - Product Detail Configuration
 *
 * Branch: feature/leader-product-detail
 *
 * Cấu hình riêng cho module Product Detail.
 * Không thay đổi cấu hình của Trang chủ hoặc module khác.
 */

(function (global) {
  "use strict";

  const config = {

    // Backend Spring Boot
    apiBaseUrl: "http://localhost:8080/api",

    // API chi tiết sản phẩm
    productDetailPath: "/product-details",

    // Đường dẫn các trang Frontend
    homeUrl: "../fe-home/index.html",

    productsUrl: "../fe-home/products.html",

    // Trang chi tiết dùng productId để lấy dữ liệu
    productPageUrl: "product.html?id={id}",

    // Thời gian chờ API
    requestTimeoutMs: 10000

  };

  global.SNEAKER_DETAIL_CONFIG = Object.freeze(config);

})(window);
