package com.nami.sushi.web.security;

import com.nami.sushi.core.entity.User;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Instant;
import java.util.Base64;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private static final byte[] KEY = new byte[32];
    private static final String SECRET = Base64.getEncoder().encodeToString(KEY);
    private final JwtTokenProvider provider = new JwtTokenProvider(SECRET, 60_000);

    @Test
    void generatesTokenForTheUserId() {
        User user = new User();
        user.setId(21L);

        assertEquals(21L, provider.getUserIdFromToken(provider.generateToken(user)));
    }

    @ParameterizedTest
    @ValueSource(longs = {0, -1})
    void rejectsNonPositiveLifetime(long lifetime) {
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider(SECRET, lifetime));
    }

    @Test
    void rejectsExpiredWrongIssuerAndWrongSignature() {
        var signingKey = Keys.hmacShaKeyFor(KEY);
        Date future = Date.from(Instant.now().plusSeconds(120));
        Date past = Date.from(Instant.now().minusSeconds(120));
        String expired = Jwts.builder().issuer("sushi").subject("21").expiration(past).signWith(signingKey).compact();
        String wrongIssuer = Jwts.builder().issuer("other").subject("21").expiration(future).signWith(signingKey).compact();
        String wrongSignature = Jwts.builder().issuer("sushi").subject("21").expiration(future)
                .signWith(Jwts.SIG.HS256.key().build()).compact();

        assertThrows(JwtException.class, () -> provider.getUserIdFromToken(expired));
        assertThrows(JwtException.class, () -> provider.getUserIdFromToken(wrongIssuer));
        assertThrows(JwtException.class, () -> provider.getUserIdFromToken(wrongSignature));
    }

    @Test
    void rejectsTokenWithoutExpiration() {
        String token = Jwts.builder().issuer("sushi").subject("21").signWith(Keys.hmacShaKeyFor(KEY)).compact();

        assertThrows(IllegalArgumentException.class, () -> provider.getUserIdFromToken(token));
    }
}
