package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Cart;
import com.nami.sushi.core.entity.Role;
import com.nami.sushi.core.entity.User;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.mapper.UserMapper;
import com.nami.sushi.core.repository.CartRepository;
import com.nami.sushi.core.repository.UserRepository;
import com.nami.sushi.web.dto.request.RegisterRequest;
import com.nami.sushi.web.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.nami.sushi.web.dto.request.LoginRequest;
import com.nami.sushi.web.security.UserPrincipal;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.Optional;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private CartRepository cartRepository;

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private AuthenticationManager authenticationManager;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, cartRepository, new UserMapper(), passwordEncoder,
                tokenProvider, authenticationManager);
    }

    @Test
    void registerCreatesUserAndCart() {
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RegisterRequest request = new RegisterRequest("SushiFan", "Fan@example.org", "test-password", "Anna");

        authService.register(request);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        ArgumentCaptor<Cart> cartCaptor = ArgumentCaptor.forClass(Cart.class);
        verify(userRepository).save(userCaptor.capture());
        verify(cartRepository).save(cartCaptor.capture());
        User user = userCaptor.getValue();
        assertEquals("sushifan", user.getUsername());
        assertEquals("fan@example.org", user.getEmail());
        assertEquals(Role.ROLE_USER, user.getRole());
        assertNotEquals(request.password(), user.getPassword());
        assertTrue(passwordEncoder.matches(request.password(), user.getPassword()));
        assertSame(user, cartCaptor.getValue().getUser());
    }

    @Test
    void registerRejectsExistingUsername() {
        when(userRepository.existsByUsername("sushifan")).thenReturn(true);
        var request = new RegisterRequest("SushiFan", "fan@example.org", "test-password", "Anna");

        ApiException ex = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(cartRepository);
    }

    @Test
    void registerRejectsDuplicateNormalizedEmail() {
        when(userRepository.existsByEmail("fan@example.org")).thenReturn(true);
        var request = new RegisterRequest("DifferentUser", "Fan@example.org", "test-password", "Anna");

        assertEquals(HttpStatus.CONFLICT, assertThrows(ApiException.class, () -> authService.register(request)).getStatus());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(cartRepository);
    }

    @Test
    void rejectsPasswordsAboveBcryptByteLimitBeforeAuthentication() {
        String password = "я".repeat(37);

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ApiException.class,
                () -> authService.register(new RegisterRequest("fan", "fan@example.org", password, "Anna"))).getStatus());
        assertThrows(BadCredentialsException.class, () -> authService.login(new LoginRequest("fan", password)));
        verifyNoInteractions(userRepository, authenticationManager);
    }

    @Test
    void loginReturnsJwtAndProfile() {
        User user = new User();
        user.setId(7L);
        user.setUsername("fan");
        user.setRole(Role.ROLE_USER);
        user.setPassword("encoded");
        when(authenticationManager.authenticate(new UsernamePasswordAuthenticationToken("fan", "test-password")))
                .thenReturn(UsernamePasswordAuthenticationToken.authenticated(new UserPrincipal(user), null, java.util.List.of()));
        when(userRepository.findById(7L)).thenReturn(Optional.of(user));
        when(tokenProvider.generateToken(user)).thenReturn("signed-token");

        var response = authService.login(new LoginRequest("fan", "test-password"));

        assertEquals("signed-token", response.token());
        assertEquals(7L, response.user().id());
    }

    @Test
    void wrongCredentialsNeverGenerateToken() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Rejected"));

        assertThrows(BadCredentialsException.class, () -> authService.login(new LoginRequest("fan", "bad-password")));

        verifyNoInteractions(tokenProvider, userRepository);
    }
}
