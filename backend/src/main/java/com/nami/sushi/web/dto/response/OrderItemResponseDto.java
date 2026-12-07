package com.nami.sushi.web.dto.response;

import java.math.BigDecimal;

public record OrderItemResponseDto(
    Long productId, String productName, BigDecimal unitPrice, int quantity
) {
}
