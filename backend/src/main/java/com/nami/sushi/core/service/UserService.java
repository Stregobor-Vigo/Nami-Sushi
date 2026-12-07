package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.User;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.mapper.UserMapper;
import com.nami.sushi.core.repository.UserRepository;
import com.nami.sushi.web.dto.request.UpdateProfileRequest;
import com.nami.sushi.web.dto.response.UserResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public UserResponseDto getProfile(Long userId) {
        return userMapper.toResponseDto(userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User")));
    }

    @Transactional
    public UserResponseDto updateProfile(Long userId, UpdateProfileRequest request) {
        User user = getUserForUpdate(userId);
        user.setName(request.name().strip());
        user.setPhone(request.phone());
        return userMapper.toResponseDto(user);
    }

    public User getUserForUpdate(Long userId) {
        return userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> ApiException.notFound("User"));
    }
}
