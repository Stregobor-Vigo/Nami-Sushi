package com.nami.sushi.core.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "addresses", indexes = @Index(name = "addresses_user_id_idx", columnList = "user_id, id"))
@Getter
@Setter
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String city;
    @Column(nullable = false, length = 120)
    private String street;
    @Column(nullable = false, length = 30)
    private String building;
    @Column(length = 30)
    private String apartment;
}
