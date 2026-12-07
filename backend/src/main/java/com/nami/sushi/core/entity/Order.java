package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders", indexes = {
        @Index(name = "orders_user_id_created_at_idx", columnList = "user_id, created_at DESC, id DESC"),
        @Index(name = "orders_created_at_idx", columnList = "created_at DESC, id DESC")
})
@Getter
@Setter
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status = OrderStatus.CREATED;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();
    @Column(nullable = false, length = 100)
    private String city;
    @Column(nullable = false, length = 120)
    private String street;
    @Column(nullable = false, length = 30)
    private String building;
    @Column(length = 30)
    private String apartment;
    @Column(length = 500)
    private String comment;
    @Column(nullable = false, precision = 20, scale = 2, check = @CheckConstraint(constraint = "total > 0"))
    private BigDecimal total;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    @Setter(AccessLevel.NONE)
    private List<OrderItem> items = new ArrayList<>();
}
