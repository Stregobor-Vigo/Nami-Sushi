package com.nami.sushi.web.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateOrderRequest(
    @NotNull @Positive Long addressId,
    @Size(max = 500) String comment
) {
}
