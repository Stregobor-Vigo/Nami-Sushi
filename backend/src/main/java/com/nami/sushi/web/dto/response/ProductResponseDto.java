package com.nami.sushi.web.dto.response;

import java.math.BigDecimal;

public record ProductResponseDto(
    Long id, String name, String description, BigDecimal price, int weight,
    String imageUrl, CategoryResponseDto category, boolean available
) {
}
