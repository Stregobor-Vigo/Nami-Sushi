package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.*;
import com.nami.sushi.web.dto.request.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository repository;

    @Mock
    private CategoryRepository categories;

    @Test
    void createsUpdatesAndSoftDeletesProduct() {
        Category category = new Category();
        category.setId(4L);
        category.setName("Rolls");
        when(categories.findById(4L)).thenReturn(Optional.of(category));
        ProductService service = new ProductService(repository, new CategoryService(categories));
        when(repository.save(any(Product.class))).thenAnswer(invocation -> {
            Product product = invocation.getArgument(0);
            product.setId(7L);
            return product;
        });

        var created = service.createProduct(request(" Salmon ", "10.20"));
        var captor = org.mockito.ArgumentCaptor.forClass(Product.class);
        verify(repository).save(captor.capture());
        Product product = captor.getValue();
        when(repository.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(product));
        when(repository.findByIdAndDeletedFalseForUpdate(7L)).thenReturn(Optional.of(product));

        assertEquals("Salmon", created.name());
        assertEquals(created, service.getProductDetails(7L));
        assertEquals(new BigDecimal("12.00"), service.updateProduct(7L, request("Roll", "12.00")).price());
        service.deleteProduct(7L);
        assertTrue(product.isDeleted());
        assertFalse(product.isAvailable());
    }

    @Test
    void searchesWithAndWithoutCategoryAndKeepsPageMetadata() {
        Pageable page = PageRequest.of(2, 5);
        ProductService service = new ProductService(repository, new CategoryService(categories));
        when(repository.findByDeletedFalseAndAvailableTrueAndNameContainingIgnoreCase("roll", page))
                .thenReturn(Page.empty(page));
        when(repository.findByDeletedFalseAndAvailableTrueAndCategoryIdAndNameContainingIgnoreCase(4L, "roll", page))
                .thenReturn(Page.empty(page));

        assertEquals(2, service.getProducts(null, "roll", page).page());
        var filtered = service.getProducts(4L, "roll", page);

        assertEquals(5, filtered.size());
        assertTrue(filtered.content().isEmpty());
        verify(repository).findByDeletedFalseAndAvailableTrueAndCategoryIdAndNameContainingIgnoreCase(4L, "roll", page);
    }

    @Test
    void rejectsMissingProductsAndMissingCategory() {
        ProductService service = new ProductService(repository, new CategoryService(categories));

        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class, () -> service.getProductDetails(7L)).getStatus());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class, () -> service.deleteProduct(7L)).getStatus());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> service.createProduct(request("Roll", "10.20"))).getStatus());
        verify(repository, never()).save(any());
    }

    private ProductRequest request(String name, String price) {
        return new ProductRequest(name, " Salmon ", new BigDecimal(price), 200, "https://example.org/roll.jpg", 4L, true);
    }
}
