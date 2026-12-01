
package com.sneakerhouse.backend.controller;

import com.sneakerhouse.backend.dto.ProductDetailDtos.ProductDetailResponse;
import com.sneakerhouse.backend.service.ProductDetailService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/product-details")
public class ProductDetailController {

    private final ProductDetailService productDetailService;

    public ProductDetailController(
            ProductDetailService productDetailService
    ) {
        this.productDetailService = productDetailService;
    }

    // =========================================
    // 1. XEM CHI TIẾT SẢN PHẨM THEO ID
    // GET /api/product-details/{id}
    // =========================================

    @GetMapping("/{id}")
    public ProductDetailResponse getById(
            @PathVariable Long id
    ) {
        return productDetailService.getById(id);
    }

    // =========================================
    // 2. LẤY SẢN PHẨM LIÊN QUAN
    // GET /api/product-details/{id}/related
    // =========================================

    @GetMapping("/{id}/related")
    public List<ProductDetailResponse> getRelated(
            @PathVariable Long id
    ) {
        return productDetailService.getRelated(id);
    }
}
