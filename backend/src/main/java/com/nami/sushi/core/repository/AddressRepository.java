package com.nami.sushi.core.repository;

import com.nami.sushi.core.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends JpaRepository<Address, Long> {

    Optional<Address> findByIdAndUserId(Long id, Long userId);
    List<Address> findAllByUserIdOrderByIdAsc(Long userId);
}
