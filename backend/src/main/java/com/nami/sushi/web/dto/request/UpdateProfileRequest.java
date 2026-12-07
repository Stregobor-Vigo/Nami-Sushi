package com.nami.sushi.web.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
    @NotBlank @Size(max = 100) String name,
    @Pattern(regexp = "[+0-9 ()-]{5,30}") String phone
) {
}
