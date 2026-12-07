package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "cart_items",
        uniqueConstraints = @UniqueConstraint(name = "cart_items_cart_id_product_id_key", columnNames = {"cart_id", "product_id"}),
        indexes = @Index(name = "cart_items_product_id_idx", columnList = "product_id"))
@Getter
@Setter
public class CartItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Cart cart;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Product product;

    @Column(nullable = false, check = @CheckConstraint(constraint = "quantity BETWEEN 1 AND 99"))
    private int quantity;
}
