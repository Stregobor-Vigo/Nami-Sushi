package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Product;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.ProductRepository;
import com.nami.sushi.web.dto.request.ProductRequest;
import com.nami.sushi.web.dto.response.PageResponseDto;
import com.nami.sushi.web.dto.response.ProductResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;

    @Transactional(readOnly = true)
    public PageResponseDto<ProductResponseDto> getProducts(Long categoryId, String name, Pageable pageable) {
        Page<Product> products = categoryId == null
                ? productRepository.findByDeletedFalseAndAvailableTrueAndNameContainingIgnoreCase(name, pageable)
                : productRepository.findByDeletedFalseAndAvailableTrueAndCategoryIdAndNameContainingIgnoreCase(
                        categoryId, name, pageable);
        return PageResponseDto.from(products.map(this::toResponseDto));
    }

    @Transactional(readOnly = true)
    public ProductResponseDto getProductDetails(Long id) {
        return toResponseDto(getProduct(id));
    }

    @Transactional
    public ProductResponseDto createProduct(ProductRequest request) {
        Product product = new Product();
        applyRequest(product, request);
        return toResponseDto(productRepository.save(product));
    }

    @Transactional
    public ProductResponseDto updateProduct(Long id, ProductRequest request) {
        Product product = getProductForUpdate(id);
        applyRequest(product, request);
        return toResponseDto(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = getProductForUpdate(id);
        product.setDeleted(true);
        product.setAvailable(false);
    }

    public Product getProduct(Long id) {
        return productRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> ApiException.notFound("Product"));
    }

    private Product getProductForUpdate(Long id) {
        return productRepository.findByIdAndDeletedFalseForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("Product"));
    }

    private void applyRequest(Product product, ProductRequest request) {
        product.setName(request.name().strip());
        product.setDescription(request.description().strip());
        product.setPrice(request.price());
        product.setWeight(request.weight());
        product.setImageUrl(request.imageUrl());
        product.setCategory(categoryService.getCategory(request.categoryId()));
        product.setAvailable(request.available());
    }

    private ProductResponseDto toResponseDto(Product product) {
        return new ProductResponseDto(
                product.getId(), product.getName(), product.getDescription(), product.getPrice(), product.getWeight(),
                product.getImageUrl(), categoryService.toResponseDto(product.getCategory()), product.isAvailable()
        );
    }
}
