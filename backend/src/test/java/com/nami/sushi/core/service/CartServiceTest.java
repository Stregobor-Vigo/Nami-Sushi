package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Cart;
import com.nami.sushi.core.entity.Product;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.CartRepository;
import com.nami.sushi.web.dto.request.AddCartItemRequest;
import com.nami.sushi.web.dto.request.UpdateCartItemRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.nami.sushi.core.entity.CartItem;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private ProductService productService;

    @Mock
    private UserService userService;

    @InjectMocks
    private CartService cartService;

    private final Cart cart = new Cart();
    private final Product product = new Product();

    @BeforeEach
    void setUp() {
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));
        product.setId(5L);
        product.setAvailable(true);
        product.setPrice(new BigDecimal("3.17"));
    }

    @Test
    void addItemMergesQuantitiesAndUsesExactPrices() {
        when(productService.getProduct(5L)).thenReturn(product);

        cartService.addItem(1L, new AddCartItemRequest(5L, 2));
        var result = cartService.addItem(1L, new AddCartItemRequest(5L, 3));

        assertEquals(1, result.items().size());
        assertEquals(5, result.items().getFirst().quantity());
        assertEquals(new BigDecimal("15.85"), result.total());
        verify(userService, times(2)).getUserForUpdate(1L);
    }

    @Test
    void unavailableProductCannotBeAdded() {
        product.setAvailable(false);
        when(productService.getProduct(5L)).thenReturn(product);

        ApiException ex = assertThrows(ApiException.class,
                () -> cartService.addItem(1L, new AddCartItemRequest(5L, 1)));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertTrue(cart.getItems().isEmpty());
    }

    @Test
    void itemOutsideUsersCartIsNotFound() {
        ApiException ex = assertThrows(ApiException.class,
                () -> cartService.updateItem(1L, 99L, new UpdateCartItemRequest(1)));

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
    }

    @Test
    void capsAccumulatedQuantityAndPreservesCartOnRejection() {
        when(productService.getProduct(5L)).thenReturn(product);
        cartService.addItem(1L, new AddCartItemRequest(5L, 99));

        assertEquals(HttpStatus.CONFLICT, assertThrows(ApiException.class,
                () -> cartService.addItem(1L, new AddCartItemRequest(5L, 1))).getStatus());

        assertEquals(99, cartService.getCartDetails(1L).items().getFirst().quantity());
    }

    @Test
    void updatesRemovesAndClearsItems() {
        CartItem item = new CartItem();
        item.setId(9L);
        item.setProduct(product);
        item.setQuantity(1);
        cart.getItems().add(item);

        assertEquals(new BigDecimal("6.34"), cartService.updateItem(1L, 9L, new UpdateCartItemRequest(2)).total());
        product.setDeleted(true);
        assertFalse(cartService.getCartDetails(1L).items().getFirst().available());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ApiException.class,
                () -> cartService.updateItem(1L, 9L, new UpdateCartItemRequest(3))).getStatus());

        cartService.deleteItem(1L, 9L);
        assertTrue(cart.getItems().isEmpty());
        cart.getItems().add(item);
        cartService.clearCart(1L);
        assertEquals(BigDecimal.ZERO, cartService.getCartDetails(1L).total());
    }
}
