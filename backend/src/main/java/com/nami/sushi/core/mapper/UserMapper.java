package com.nami.sushi.core.mapper;

import com.nami.sushi.core.entity.Role;
import com.nami.sushi.core.entity.User;
import com.nami.sushi.web.dto.request.RegisterRequest;
import com.nami.sushi.web.dto.response.UserResponseDto;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class UserMapper {

    public User toEntity(RegisterRequest request) {
        User user = new User();
        user.setUsername(request.username().toLowerCase(Locale.ROOT));
        user.setEmail(request.email().toLowerCase(Locale.ROOT));
        user.setName(request.name().strip());
        user.setRole(Role.ROLE_USER);
        return user;
    }

    public UserResponseDto toResponseDto(User user) {
        return new UserResponseDto(
                user.getId(), user.getUsername(), user.getEmail(), user.getName(), user.getPhone(), user.getRole().name()
        );
    }
}
