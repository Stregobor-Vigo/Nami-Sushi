package com.nami.sushi.web.dto.response;

public record AddressResponseDto(
    Long id, String city, String street, String building, String apartment
) {
}
