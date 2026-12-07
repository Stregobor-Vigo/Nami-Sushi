package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.mapper.UserMapper;
import com.nami.sushi.core.repository.*;
import com.nami.sushi.web.dto.request.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository repository;

    private final UserMapper mapper = new UserMapper();

    @Test
    void readsAndUpdatesProfile() {
        User user = new User();
        user.setId(3L);
        user.setRole(Role.ROLE_USER);
        user.setName("Old name");
        when(repository.findById(3L)).thenReturn(Optional.of(user));
        when(repository.findByIdForUpdate(3L)).thenReturn(Optional.of(user));
        UserService service = new UserService(repository, mapper);

        assertEquals("Old name", service.getProfile(3L).name());
        var profile = service.updateProfile(3L, new UpdateProfileRequest(" New name ", "+3751234567"));

        assertEquals("New name", profile.name());
        assertEquals("+3751234567", profile.phone());
        assertEquals("New name", user.getName());
    }

    @Test
    void missingUserCannotReadOrUpdateProfile() {
        UserService service = new UserService(repository, mapper);

        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class, () -> service.getProfile(3L)).getStatus());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> service.updateProfile(3L, new UpdateProfileRequest("Name", null))).getStatus());
    }
}
