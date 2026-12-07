package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Review;
import com.nami.sushi.core.repository.ReviewRepository;
import com.nami.sushi.web.dto.request.ReviewRequest;
import com.nami.sushi.web.dto.response.PageResponseDto;
import com.nami.sushi.web.dto.response.ReviewResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductService productService;
    private final UserService userService;

    @Transactional(readOnly = true)
    public PageResponseDto<ReviewResponseDto> getReviews(Long productId, Pageable pageable) {
        productService.getProduct(productId);
        return PageResponseDto.from(reviewRepository.findAllByProductId(productId, pageable).map(this::toResponseDto));
    }

    @Transactional
    public ReviewResponseDto createReview(Long userId, Long productId, ReviewRequest request) {
        Review review = new Review();
        review.setUser(userService.getUserForUpdate(userId));
        review.setProduct(productService.getProduct(productId));
        review.setRating(request.rating());
        review.setComment(request.comment());
        return toResponseDto(reviewRepository.save(review));
    }

    private ReviewResponseDto toResponseDto(Review review) {
        return new ReviewResponseDto(
                review.getId(), review.getUser().getUsername(), review.getRating(),
                review.getComment(), review.getCreatedAt()
        );
    }
}
