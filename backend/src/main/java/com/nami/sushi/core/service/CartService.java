package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Cart;
import com.nami.sushi.core.entity.CartItem;
import com.nami.sushi.core.entity.Product;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.CartRepository;
import com.nami.sushi.web.dto.request.AddCartItemRequest;
import com.nami.sushi.web.dto.request.UpdateCartItemRequest;
import com.nami.sushi.web.dto.response.CartItemResponseDto;
import com.nami.sushi.web.dto.response.CartResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final ProductService productService;
    private final UserService userService;

    @Transactional(readOnly = true)
    public CartResponseDto getCartDetails(Long userId) {
        return toResponseDto(getCart(userId));
    }

    @Transactional
    public CartResponseDto addItem(Long userId, AddCartItemRequest request) {
        userService.getUserForUpdate(userId);
        Cart cart = getCart(userId);
        Product product = productService.getProduct(request.productId());
        requireAvailable(product);
        CartItem item = cart.getItems().stream()
                .filter(existing -> existing.getProduct().getId().equals(product.getId()))
                .findFirst()
                .orElseGet(() -> addNewItem(cart, product));

        int quantity = item.getQuantity() + request.quantity();
        if (quantity > 99) {
            throw ApiException.conflict("Quantity cannot exceed 99");
        }
        item.setQuantity(quantity);
        cartRepository.flush();
        return toResponseDto(cart);
    }

    @Transactional
    public CartResponseDto updateItem(Long userId, Long itemId, UpdateCartItemRequest request) {
        userService.getUserForUpdate(userId);
        Cart cart = getCart(userId);
        CartItem item = getItem(cart, itemId);
        requireAvailable(item.getProduct());
        item.setQuantity(request.quantity());
        return toResponseDto(cart);
    }

    @Transactional
    public void deleteItem(Long userId, Long itemId) {
        userService.getUserForUpdate(userId);
        Cart cart = getCart(userId);
        cart.getItems().remove(getItem(cart, itemId));
    }

    @Transactional
    public void clearCart(Long userId) {
        userService.getUserForUpdate(userId);
        getCart(userId).getItems().clear();
    }

    public Cart getCart(Long userId) {
        return cartRepository.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Cart"));
    }

    private CartItem addNewItem(Cart cart, Product product) {
        CartItem item = new CartItem();
        item.setCart(cart);
        item.setProduct(product);
        cart.getItems().add(item);
        return item;
    }

    private CartItem getItem(Cart cart, Long itemId) {
        return cart.getItems().stream().filter(item -> itemId.equals(item.getId())).findFirst()
                .orElseThrow(() -> ApiException.notFound("Cart item"));
    }

    private void requireAvailable(Product product) {
        if (!product.isAvailable() || product.isDeleted()) {
            throw ApiException.conflict("Product is unavailable");
        }
    }

    private CartResponseDto toResponseDto(Cart cart) {
        List<CartItemResponseDto> items = cart.getItems().stream().map(this::toResponseDto).toList();
        BigDecimal total = items.stream().map(CartItemResponseDto::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponseDto(cart.getId(), items, total);
    }

    private CartItemResponseDto toResponseDto(CartItem item) {
        Product product = item.getProduct();
        return new CartItemResponseDto(
                item.getId(), product.getId(), product.getName(), product.getPrice(), item.getQuantity(),
                product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())),
                product.isAvailable() && !product.isDeleted()
        );
    }
}
