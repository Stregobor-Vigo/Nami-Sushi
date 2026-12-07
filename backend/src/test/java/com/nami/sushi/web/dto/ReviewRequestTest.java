package com.nami.sushi.web.dto;

import com.nami.sushi.web.dto.request.ReviewRequest;
import jakarta.validation.Validation;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ReviewRequestTest {

    @ParameterizedTest
    @CsvSource({"null, false", "0, false", "1, true", "5, true", "6, false"})
    void validatesRatingBoundaries(String input, boolean valid) {
        Integer rating = input.equals("null") ? null : Integer.valueOf(input);
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var errors = factory.getValidator().validate(new ReviewRequest(rating, "Fresh"));
            assertEquals(valid, errors.isEmpty());
            if (!valid) {
                assertEquals("rating", errors.iterator().next().getPropertyPath().toString());
            }
        }
    }
}
