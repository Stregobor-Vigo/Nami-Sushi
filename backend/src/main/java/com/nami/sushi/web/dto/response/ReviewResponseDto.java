package com.nami.sushi.web.dto.response;

import java.time.Instant;

public record ReviewResponseDto(
    Long id, String username, int rating, String comment, Instant createdAt
) {
}
