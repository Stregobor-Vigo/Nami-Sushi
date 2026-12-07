package com.nami.sushi.web.dto.response;

public record AuthResponseDto(
    String token, UserResponseDto user
) {
}
