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
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AddressServiceTest {

    @Mock
    private AddressRepository repository;

    @Mock
    private UserService users;

    @InjectMocks
    private AddressService service;

    @Test
    void createsReadsUpdatesAndDeletesOwnedAddress() {
        User owner = new User();
        when(users.getUserForUpdate(3L)).thenReturn(owner);
        when(repository.save(any(Address.class))).thenAnswer(invocation -> {
            Address address = invocation.getArgument(0);
            address.setId(5L);
            return address;
        });

        var created = service.createAddress(3L, new AddressRequest(" Minsk ", " Central ", " 10 ", null));
        var captor = org.mockito.ArgumentCaptor.forClass(Address.class);
        verify(repository).save(captor.capture());
        Address address = captor.getValue();
        when(repository.findByIdAndUserId(5L, 3L)).thenReturn(Optional.of(address));
        when(repository.findAllByUserIdOrderByIdAsc(3L)).thenReturn(List.of(address));

        assertSame(owner, address.getUser());
        assertEquals("Central", created.street());
        assertEquals(List.of(created), service.getAddresses(3L));
        assertEquals(created, service.getAddressDetails(3L, 5L));
        assertEquals("New", service.updateAddress(3L, 5L, new AddressRequest("Minsk", "New", "2", "1")).street());
        service.deleteAddress(3L, 5L);
        verify(repository).delete(address);
    }

    @Test
    void addressOutsideOwnersScopeCannotBeChanged() {
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> service.deleteAddress(3L, 5L)).getStatus());
        verify(repository).findByIdAndUserId(5L, 3L);
        verify(repository, never()).delete(any());
    }
}
