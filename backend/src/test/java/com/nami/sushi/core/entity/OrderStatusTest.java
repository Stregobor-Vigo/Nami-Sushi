package com.nami.sushi.core.entity;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.Set;

import static com.nami.sushi.core.entity.OrderStatus.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

class OrderStatusTest {

    @ParameterizedTest
    @EnumSource(OrderStatus.class)
    void allowsExactlyTheExpectedTransitions(OrderStatus from) {
        Set<OrderStatus> allowed = switch (from) {
            case CREATED -> Set.of(CONFIRMED, CANCELLED);
            case CONFIRMED -> Set.of(PREPARING, CANCELLED);
            case PREPARING -> Set.of(DELIVERING);
            case DELIVERING -> Set.of(COMPLETED);
            case COMPLETED, CANCELLED -> Set.of();
        };
        for (OrderStatus to : OrderStatus.values()) {
            assertEquals(allowed.contains(to), from.canTransitionTo(to), () -> from + " -> " + to);
        }
    }
}
