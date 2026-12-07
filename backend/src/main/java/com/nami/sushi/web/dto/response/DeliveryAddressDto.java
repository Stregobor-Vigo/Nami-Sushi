package com.nami.sushi.web.dto.response;

public record DeliveryAddressDto(
    String city, String street, String building, String apartment
) {
}
