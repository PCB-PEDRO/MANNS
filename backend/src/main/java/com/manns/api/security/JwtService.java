package com.manns.api.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.manns.api.model.Usuario;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String ISSUER = "manns-api";

    private final Algorithm algorithm;
    private final JWTVerifier verifier;
    private final long expirationMs;

    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.algorithm = Algorithm.HMAC256(secret);
        this.verifier = JWT.require(this.algorithm)
            .withIssuer(ISSUER)
            .build();
        this.expirationMs = expirationMs;
    }

    public String generateToken(Usuario usuario) {
        Instant now = Instant.now();
        return JWT.create()
            .withIssuer(ISSUER)
            .withSubject(usuario.getId().toString())
            .withClaim("email", usuario.getEmail())
            .withIssuedAt(now)
            .withExpiresAt(now.plusMillis(expirationMs))
            .sign(algorithm);
    }

    public Optional<UUID> validateAndExtractUserId(String token) {
        try {
            DecodedJWT decoded = verifier.verify(token);
            return Optional.of(UUID.fromString(decoded.getSubject()));
        } catch (JWTVerificationException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}
