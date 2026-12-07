package com.nami.sushi.web.dto.request;

import com.nami.sushi.core.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
    @NotNull OrderStatus status
) {
}
