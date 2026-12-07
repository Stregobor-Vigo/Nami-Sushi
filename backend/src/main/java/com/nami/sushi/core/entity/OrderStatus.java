package com.nami.sushi.core.entity;

public enum OrderStatus {
    CREATED,
    CONFIRMED,
    PREPARING,
    DELIVERING,
    COMPLETED,
    CANCELLED;

    public boolean canCancel() {
        return this == CREATED || this == CONFIRMED;
    }

    public boolean canTransitionTo(OrderStatus status) {
        if (status == CANCELLED) {
            return canCancel();
        }
        return switch (this) {
            case CREATED -> status == CONFIRMED;
            case CONFIRMED -> status == PREPARING;
            case PREPARING -> status == DELIVERING;
            case DELIVERING -> status == COMPLETED;
            case COMPLETED, CANCELLED -> false;
        };
    }
}
