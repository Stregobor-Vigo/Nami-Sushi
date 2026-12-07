package com.nami.sushi.web.dto.response;

public record UserResponseDto(
    Long id, String username, String email, String name, String phone, String role
) {
}
