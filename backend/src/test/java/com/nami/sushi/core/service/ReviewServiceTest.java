package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.*;
import com.nami.sushi.web.dto.request.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository repository;

    @Mock
    private ProductService products;

    @Mock
    private UserService users;

    @InjectMocks
    private ReviewService service;

    @Test
    void createsAndReadsReview() {
        User user = new User();
        user.setUsername("anna");
        when(users.getUserForUpdate(3L)).thenReturn(user);
        Product product = new Product();
        when(products.getProduct(4L)).thenReturn(product);
        when(repository.save(any(Review.class))).thenAnswer(invocation -> {
            Review review = invocation.getArgument(0);
            review.setId(5L);
            return review;
        });

        var created = service.createReview(3L, 4L, new ReviewRequest(5, "Fresh"));
        var captor = org.mockito.ArgumentCaptor.forClass(Review.class);
        verify(repository).save(captor.capture());
        Review review = captor.getValue();
        Pageable page = PageRequest.of(0, 10);
        when(repository.findAllByProductId(4L, page)).thenReturn(new PageImpl<>(List.of(review), page, 1));

        assertEquals(5, created.rating());
        assertEquals("anna", created.username());
        assertSame(product, review.getProduct());
        assertEquals(List.of(created), service.getReviews(4L, page).content());
    }

    @Test
    void missingProductPreventsReviewCreation() {
        when(products.getProduct(4L)).thenThrow(ApiException.notFound("Product"));

        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> service.createReview(3L, 4L, new ReviewRequest(1, null))).getStatus());
        verifyNoInteractions(repository);
    }

    @Test
    void propagatesDuplicateReviewConstraint() {
        when(repository.save(any(Review.class))).thenThrow(new DataIntegrityViolationException("Duplicate review"));

        assertThrows(DataIntegrityViolationException.class,
                () -> service.createReview(3L, 4L, new ReviewRequest(1, null)));
    }
}
