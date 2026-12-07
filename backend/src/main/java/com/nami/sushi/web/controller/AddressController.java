package com.nami.sushi.web.controller;

import com.nami.sushi.core.service.AddressService;
import com.nami.sushi.web.dto.request.AddressRequest;
import com.nami.sushi.web.dto.response.AddressResponseDto;
import com.nami.sushi.web.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;

    @GetMapping
    public List<AddressResponseDto> getAddresses(@AuthenticationPrincipal UserPrincipal principal) {
        return addressService.getAddresses(principal.getId());
    }

    @GetMapping("/{id}")
    public AddressResponseDto getAddress(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return addressService.getAddressDetails(principal.getId(), id);
    }

    @PostMapping
    public ResponseEntity<AddressResponseDto> createAddress(
            @AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody AddressRequest request
    ) {
        AddressResponseDto address = addressService.createAddress(principal.getId(), request);
        return ResponseEntity.created(URI.create("/api/v1/addresses/" + address.id())).body(address);
    }

    @PutMapping("/{id}")
    public AddressResponseDto updateAddress(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody AddressRequest request
    ) {
        return addressService.updateAddress(principal.getId(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        addressService.deleteAddress(principal.getId(), id);
    }
}
