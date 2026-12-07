package com.nami.sushi.web.controller;

import com.nami.sushi.core.service.OrderService;
import com.nami.sushi.web.dto.request.CreateOrderRequest;
import com.nami.sushi.web.dto.response.OrderResponseDto;
import com.nami.sushi.web.dto.response.PageResponseDto;
import com.nami.sushi.web.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponseDto> createOrder(
            @AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody CreateOrderRequest request
    ) {
        OrderResponseDto order = orderService.createOrder(principal.getId(), request);
        return ResponseEntity.created(URI.create("/api/v1/orders/" + order.id())).body(order);
    }

    @GetMapping
    public PageResponseDto<OrderResponseDto> getOrders(
            @AuthenticationPrincipal UserPrincipal principal, @PageableDefault(size = 20) Pageable pageable
    ) {
        return orderService.getOrders(principal.getId(), PageRequest.of(
                pageable.getPageNumber(), pageable.getPageSize(), Sort.by(Sort.Direction.DESC, "createdAt", "id")));
    }

    @GetMapping("/{id}")
    public OrderResponseDto getOrder(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return orderService.getOrder(principal.getId(), id);
    }

    @PostMapping("/{id}/cancel")
    public OrderResponseDto cancelOrder(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return orderService.cancelOrder(principal.getId(), id);
    }
}
