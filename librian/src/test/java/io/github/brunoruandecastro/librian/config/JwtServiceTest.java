package io.github.brunoruandecastro.librian.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class JwtServiceTest {

    private static final String STRONG_SECRET = "prod-secret-key-with-more-than-32-characters-123456";

    @Test
    void shouldRejectDefaultSecretOutsideLocalOrTestProfile() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");

        assertThrows(
                IllegalStateException.class,
                () -> new JwtService(JwtService.DEFAULT_DEV_SECRET, 60_000L, 60_000L, prodEnv));
    }

    @Test
    void shouldAllowDefaultSecretInLocalProfile() {
        MockEnvironment localEnv = new MockEnvironment();
        localEnv.setActiveProfiles("local");

        JwtService service = new JwtService(JwtService.DEFAULT_DEV_SECRET, 60_000L, 60_000L, localEnv);
        UUID userId = UUID.randomUUID();
        String token = service.generateToken(userId, "user@example.com");

        assertTrue(service.isValidAccessToken(token));
        assertEquals(userId, service.extractUserId(token));
    }

    @Test
    void shouldRejectShortSecret() {
        MockEnvironment localEnv = new MockEnvironment();
        localEnv.setActiveProfiles("local");

        assertThrows(
                IllegalStateException.class,
                () -> new JwtService("too-short-secret", 60_000L, 60_000L, localEnv));
    }

    @Test
    void shouldSeparateAccessAndSetupTokens() {
        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("prod");

        JwtService service = new JwtService(STRONG_SECRET, 60_000L, 60_000L, prodEnv);
        UUID userId = UUID.randomUUID();

        String accessToken = service.generateToken(userId, "user@example.com");
        String setupToken = service.generateSetupToken(userId, "user@example.com");

        assertTrue(service.isValidAccessToken(accessToken));
        assertFalse(service.isValidSetupToken(accessToken));

        assertTrue(service.isValidSetupToken(setupToken));
        assertFalse(service.isValidAccessToken(setupToken));
    }

    @Test
    void shouldRejectExpiredTokens() {
        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("prod");

        JwtService service = new JwtService(STRONG_SECRET, -1000L, -1000L, prodEnv);
        UUID userId = UUID.randomUUID();

        assertFalse(service.isValidAccessToken(service.generateToken(userId, "user@example.com")));
        assertFalse(service.isValidSetupToken(service.generateSetupToken(userId, "user@example.com")));
    }
}
