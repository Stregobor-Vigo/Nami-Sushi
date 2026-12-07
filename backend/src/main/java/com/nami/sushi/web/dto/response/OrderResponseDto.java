package com.nami.sushi.web.dto.response;

import com.nami.sushi.core.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponseDto(
    Long id, Long userId, OrderStatus status, Instant createdAt,
    DeliveryAddressDto address, String comment, List<OrderItemResponseDto> items, BigDecimal total
) {
}
