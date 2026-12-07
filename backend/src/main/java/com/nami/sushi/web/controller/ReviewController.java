package com.nami.sushi.web.controller;

import com.nami.sushi.core.service.ReviewService;
import com.nami.sushi.web.dto.request.ReviewRequest;
import com.nami.sushi.web.dto.response.PageResponseDto;
import com.nami.sushi.web.dto.response.ReviewResponseDto;
import com.nami.sushi.web.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/products/{productId}/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping
    public PageResponseDto<ReviewResponseDto> getReviews(
            @PathVariable Long productId, @PageableDefault(size = 20) Pageable pageable
    ) {
        return reviewService.getReviews(productId, PageRequest.of(
                pageable.getPageNumber(), pageable.getPageSize(), Sort.by(Sort.Direction.DESC, "createdAt", "id")));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponseDto createReview(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long productId,
            @Valid @RequestBody ReviewRequest request
    ) {
        return reviewService.createReview(principal.getId(), productId, request);
    }
}
