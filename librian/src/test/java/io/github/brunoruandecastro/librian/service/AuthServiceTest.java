package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.config.JwtService;
import io.github.brunoruandecastro.librian.dto.auth.AuthTokenResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.MagicLinkVerifyResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.PasswordLoginRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.SetPasswordRequestDTO;
import io.github.brunoruandecastro.librian.entity.MagicLinkToken;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.repository.MagicLinkTokenRepository;
import io.github.brunoruandecastro.librian.repository.UserRepository;

class AuthServiceTest {

    private UserRepository userRepository;
    private MagicLinkTokenRepository magicLinkTokenRepository;
    private JwtService jwtService;
    private PasswordEncoder passwordEncoder;
    private MagicLinkMailService magicLinkMailService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        magicLinkTokenRepository = mock(MagicLinkTokenRepository.class);
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("test");
        jwtService = new JwtService("test-secret-key-with-at-least-32-characters-0000", 60_000L, 60_000L, env);
        passwordEncoder = new BCryptPasswordEncoder();
        magicLinkMailService = mock(MagicLinkMailService.class);
        authService = new AuthService(
                userRepository,
                magicLinkTokenRepository,
                jwtService,
                passwordEncoder,
                magicLinkMailService);
    }

    @Test
    void verifyMagicLinkShouldRejectAlreadyUsedToken() {
        MagicLinkToken token = new MagicLinkToken();
        token.setExpiresAt(Date.from(Instant.now().plusSeconds(300)));
        token.setUsedAt(new Date());
        when(magicLinkTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.verifyMagicLink("raw-token"));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void verifyMagicLinkShouldReturnSetupTokenWhenUserHasNoPassword() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("reader@example.com");
        user.setName("Reader");

        MagicLinkToken token = new MagicLinkToken();
        token.setUser(user);
        token.setExpiresAt(Date.from(Instant.now().plusSeconds(300)));

        when(magicLinkTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(token));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(magicLinkTokenRepository.save(any(MagicLinkToken.class))).thenAnswer(inv -> inv.getArgument(0));

        MagicLinkVerifyResponseDTO response = authService.verifyMagicLink("raw-token");

        assertTrue(response.isEmailVerified());
        assertTrue(response.isNeedsPassword());
        assertNotNull(response.getSetupToken());
        assertNotNull(token.getUsedAt());
    }

    @Test
    void setPasswordShouldRejectWhenPasswordAlreadyExists() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("reader@example.com");
        user.setEmailVerified(true);
        user.setPasswordHash(passwordEncoder.encode("existing-password"));

        String setupToken = jwtService.generateSetupToken(userId, user.getEmail());
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        SetPasswordRequestDTO request = new SetPasswordRequestDTO();
        request.setSetupToken(setupToken);
        request.setPassword("new-password-123");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.setPassword(request));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void loginWithPasswordShouldSucceedWithValidCredentialsAndRejectWrongPassword() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("reader@example.com");
        user.setEmailVerified(true);
        user.setPasswordHash(passwordEncoder.encode("correct-password"));

        when(userRepository.findByEmail("reader@example.com")).thenReturn(Optional.of(user));

        PasswordLoginRequestDTO validReq = new PasswordLoginRequestDTO();
        validReq.setEmail("reader@example.com");
        validReq.setPassword("correct-password");

        AuthTokenResponseDTO response = authService.loginWithPassword(validReq);
        assertNotNull(response.getToken());
        assertTrue(jwtService.isValidAccessToken(response.getToken()));

        PasswordLoginRequestDTO wrongReq = new PasswordLoginRequestDTO();
        wrongReq.setEmail("reader@example.com");
        wrongReq.setPassword("wrong-password");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.loginWithPassword(wrongReq));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
    }
}
