package com.nami.sushi.web.dto.response;

import java.math.BigDecimal;

public record CartItemResponseDto(
    Long id, Long productId, String productName, BigDecimal unitPrice,
    int quantity, BigDecimal total, boolean available
) {
}
