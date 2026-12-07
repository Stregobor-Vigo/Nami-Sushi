package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Cart;
import com.nami.sushi.core.entity.User;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.mapper.UserMapper;
import com.nami.sushi.core.repository.CartRepository;
import com.nami.sushi.core.repository.UserRepository;
import com.nami.sushi.web.dto.request.LoginRequest;
import com.nami.sushi.web.dto.request.RegisterRequest;
import com.nami.sushi.web.dto.response.AuthResponseDto;
import com.nami.sushi.web.security.JwtTokenProvider;
import com.nami.sushi.web.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public void register(RegisterRequest request) {
        if (isPasswordTooLong(request.password())) {
            throw ApiException.badRequest("Password must be at most 72 UTF-8 bytes");
        }

        User user = userMapper.toEntity(request);
        if (userRepository.existsByUsername(user.getUsername()) || userRepository.existsByEmail(user.getEmail())) {
            throw ApiException.conflict("Username or email already in use");
        }

        user.setPassword(passwordEncoder.encode(request.password()));
        Cart cart = new Cart();
        cart.setUser(userRepository.save(user));
        cartRepository.save(cart);
    }

    @Transactional(readOnly = true)
    public AuthResponseDto login(LoginRequest request) {
        if (isPasswordTooLong(request.password())) {
            throw new BadCredentialsException("Invalid credentials");
        }

        var authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.usernameOrEmail(), request.password())
        );
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        return new AuthResponseDto(tokenProvider.generateToken(user), userMapper.toResponseDto(user));
    }

    private boolean isPasswordTooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > 72;
    }
}
