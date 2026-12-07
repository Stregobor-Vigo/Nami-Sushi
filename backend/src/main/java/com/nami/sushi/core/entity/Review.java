package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "reviews",
        uniqueConstraints = @UniqueConstraint(name = "reviews_product_id_user_id_key", columnNames = {"product_id", "user_id"}),
        indexes = {
                @Index(name = "reviews_user_id_idx", columnList = "user_id"),
                @Index(name = "reviews_product_id_created_at_idx", columnList = "product_id, created_at DESC, id DESC")
        })
@Getter
@Setter
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Product product;

    @Column(nullable = false, check = @CheckConstraint(constraint = "rating BETWEEN 1 AND 5"))
    private int rating;
    @Column(length = 1000)
    private String comment;
    @Column(nullable = false)
    private Instant createdAt = Instant.now();
}
