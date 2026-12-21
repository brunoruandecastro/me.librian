package io.github.brunoruandecastro.librian.config;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    static final String DEFAULT_DEV_SECRET = "librian-dev-secret-key-change-me-in-production-32chars";
    private static final int MIN_SECRET_BYTES = 32;
    private static final String CLAIM_TYPE = "typ";
    private static final String TYPE_ACCESS = "access";
    private static final String TYPE_SETUP = "setup";

    private final SecretKey secretKey;
    private final long expirationMs;
    private final long setupExpirationMs;

    public JwtService(
            @Value("${librian.jwt.secret}") String secret,
            @Value("${librian.jwt.expiration-ms}") long expirationMs,
            @Value("${librian.jwt.setup-expiration-ms:900000}") long setupExpirationMs,
            Environment environment) {
        validateSecret(secret, environment);
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
        this.setupExpirationMs = setupExpirationMs;
    }

    private static void validateSecret(String secret, Environment environment) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "librian.jwt.secret must be configured with at least " + MIN_SECRET_BYTES + " bytes.");
        }
        boolean isDevOrTest = environment != null && Arrays.stream(environment.getActiveProfiles())
                .anyMatch(profile -> "local".equalsIgnoreCase(profile) || "test".equalsIgnoreCase(profile));
        if (!isDevOrTest && DEFAULT_DEV_SECRET.equals(secret)) {
            throw new IllegalStateException(
                    "Default development JWT secret cannot be used outside the 'local' or 'test' profile. Set JWT_SECRET.");
        }
    }

    public String generateToken(UUID userId, String email) {
        Date now = new Date();
        return Jwts.builder()
                .subject(userId.toString())
                .claim("email", email)
                .claim(CLAIM_TYPE, TYPE_ACCESS)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(secretKey)
                .compact();
    }

    public String generateSetupToken(UUID userId, String email) {
        Date now = new Date();
        return Jwts.builder()
                .subject(userId.toString())
                .claim("email", email)
                .claim(CLAIM_TYPE, TYPE_SETUP)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + setupExpirationMs))
                .signWith(secretKey)
                .compact();
    }

    public UUID extractUserId(String token) {
        return UUID.fromString(parseClaims(token).getSubject());
    }

    public boolean isValidAccessToken(String token) {
        try {
            Claims claims = parseClaims(token);
            if (!claims.getExpiration().after(new Date())) {
                return false;
            }
            return TYPE_ACCESS.equals(claims.get(CLAIM_TYPE, String.class));
        } catch (Exception e) {
            return false;
        }
    }

    public boolean isValidSetupToken(String token) {
        try {
            Claims claims = parseClaims(token);
            return claims.getExpiration().after(new Date())
                    && TYPE_SETUP.equals(claims.get(CLAIM_TYPE, String.class));
        } catch (Exception e) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
