package com.nami.sushi.web.security;

import com.nami.sushi.core.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserPrincipal loadUserByUsername(String usernameOrEmail) {
        String login = usernameOrEmail.strip().toLowerCase(Locale.ROOT);
        return userRepository.findByUsernameOrEmail(login, login)
                .map(UserPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    public Optional<UserPrincipal> findById(Long id) {
        return userRepository.findById(id).map(UserPrincipal::new);
    }
}
