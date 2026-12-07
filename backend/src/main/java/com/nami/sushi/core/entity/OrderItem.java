package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "order_items",
        uniqueConstraints = @UniqueConstraint(name = "order_items_order_id_product_id_key", columnNames = {"order_id", "product_id"}),
        indexes = @Index(name = "order_items_product_id_idx", columnList = "product_id"))
@Getter
@Setter
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Product product;

    @Column(nullable = false, length = 120)
    private String productName;
    @Column(nullable = false, precision = 10, scale = 2, check = @CheckConstraint(constraint = "unit_price > 0"))
    private BigDecimal unitPrice;
    @Column(nullable = false, check = @CheckConstraint(constraint = "quantity BETWEEN 1 AND 99"))
    private int quantity;
}
