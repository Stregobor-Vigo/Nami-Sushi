package com.nami.sushi.web.security;

import com.nami.sushi.core.entity.User;
import lombok.Getter;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

@Getter
public class UserPrincipal extends org.springframework.security.core.userdetails.User {

    private final Long id;

    public UserPrincipal(User user) {
        super(user.getUsername(), user.getPassword(), List.of(new SimpleGrantedAuthority(user.getRole().name())));
        this.id = user.getId();
    }
}
