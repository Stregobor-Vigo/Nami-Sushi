package com.nami.sushi.web.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.URL;

import java.math.BigDecimal;

public record ProductRequest(
    @NotBlank @Size(max = 120) String name,
    @NotBlank @Size(max = 2000) String description,
    @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal price,
    @NotNull @Positive Integer weight,
    @NotBlank @Size(max = 2048) @URL @Pattern(regexp = "https?://.+") String imageUrl,
    @NotNull @Positive Long categoryId,
    @NotNull Boolean available
) {
}
