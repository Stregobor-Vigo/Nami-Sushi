package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;

@Entity
@Table(name = "products", indexes = @Index(name = "products_category_id_idx", columnList = "category_id"))
@Getter
@Setter
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;
    @Column(nullable = false, length = 2000)
    private String description;
    @Column(nullable = false, precision = 10, scale = 2, check = @CheckConstraint(constraint = "price > 0"))
    private BigDecimal price;
    @Column(nullable = false, check = @CheckConstraint(constraint = "weight > 0"))
    private int weight;
    @Column(nullable = false, length = 2048)
    private String imageUrl;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Category category;

    @Column(nullable = false)
    private boolean available;

    @Column(nullable = false)
    @ColumnDefault("false")
    private boolean deleted;
}
