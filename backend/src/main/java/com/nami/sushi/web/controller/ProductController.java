package com.nami.sushi.web.controller;

import com.nami.sushi.core.service.ProductService;
import com.nami.sushi.web.dto.response.PageResponseDto;
import com.nami.sushi.web.dto.response.ProductResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public PageResponseDto<ProductResponseDto> getProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "") String name,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return productService.getProducts(categoryId, name.strip(),
                PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("id")));
    }

    @GetMapping("/{id}")
    public ProductResponseDto getProduct(@PathVariable Long id) {
        return productService.getProductDetails(id);
    }
}
