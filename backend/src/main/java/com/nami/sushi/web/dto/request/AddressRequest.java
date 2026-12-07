package com.nami.sushi.web.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddressRequest(
    @NotBlank @Size(max = 100) String city,
    @NotBlank @Size(max = 120) String street,
    @NotBlank @Size(max = 30) String building,
    @Size(max = 30) String apartment
) {
}
