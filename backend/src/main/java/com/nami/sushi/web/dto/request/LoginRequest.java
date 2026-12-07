package com.nami.sushi.web.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @NotBlank @Size(max = 254) String usernameOrEmail,
    @NotBlank @Size(max = 72) String password
) {
}
