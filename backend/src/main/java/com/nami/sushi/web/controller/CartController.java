package com.nami.sushi.web.controller;

import com.nami.sushi.core.service.CartService;
import com.nami.sushi.web.dto.request.AddCartItemRequest;
import com.nami.sushi.web.dto.request.UpdateCartItemRequest;
import com.nami.sushi.web.dto.response.CartResponseDto;
import com.nami.sushi.web.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public CartResponseDto getCart(@AuthenticationPrincipal UserPrincipal principal) {
        return cartService.getCartDetails(principal.getId());
    }

    @PostMapping("/items")
    public CartResponseDto addItem(
            @AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody AddCartItemRequest request
    ) {
        return cartService.addItem(principal.getId(), request);
    }

    @PatchMapping("/items/{id}")
    public CartResponseDto updateItem(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return cartService.updateItem(principal.getId(), id, request);
    }

    @DeleteMapping("/items/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItem(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        cartService.deleteItem(principal.getId(), id);
    }

    @DeleteMapping("/items")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearCart(@AuthenticationPrincipal UserPrincipal principal) {
        cartService.clearCart(principal.getId());
    }
}
