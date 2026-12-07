package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Address;
import com.nami.sushi.core.entity.User;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.AddressRepository;
import com.nami.sushi.web.dto.request.AddressRequest;
import com.nami.sushi.web.dto.response.AddressResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserService userService;

    @Transactional(readOnly = true)
    public List<AddressResponseDto> getAddresses(Long userId) {
        return addressRepository.findAllByUserIdOrderByIdAsc(userId).stream().map(this::toResponseDto).toList();
    }

    @Transactional(readOnly = true)
    public AddressResponseDto getAddressDetails(Long userId, Long id) {
        return toResponseDto(getAddress(userId, id));
    }

    @Transactional
    public AddressResponseDto createAddress(Long userId, AddressRequest request) {
        User user = userService.getUserForUpdate(userId);
        Address address = new Address();
        address.setUser(user);
        applyRequest(address, request);
        return toResponseDto(addressRepository.save(address));
    }

    @Transactional
    public AddressResponseDto updateAddress(Long userId, Long id, AddressRequest request) {
        userService.getUserForUpdate(userId);
        Address address = getAddress(userId, id);
        applyRequest(address, request);
        return toResponseDto(address);
    }

    @Transactional
    public void deleteAddress(Long userId, Long id) {
        userService.getUserForUpdate(userId);
        addressRepository.delete(getAddress(userId, id));
    }

    public Address getAddress(Long userId, Long id) {
        return addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Address"));
    }

    private void applyRequest(Address address, AddressRequest request) {
        address.setCity(request.city().strip());
        address.setStreet(request.street().strip());
        address.setBuilding(request.building().strip());
        address.setApartment(request.apartment());
    }

    private AddressResponseDto toResponseDto(Address address) {
        return new AddressResponseDto(
                address.getId(), address.getCity(), address.getStreet(), address.getBuilding(), address.getApartment()
        );
    }
}
