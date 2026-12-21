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
import io.github.brunoruandecastro.librian.dto.auth.AuthProfileResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.AuthTokenResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.ChangePasswordRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.MagicLinkResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.MagicLinkVerifyResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.PasswordLoginRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.PasswordResetConfirmRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.PasswordResetRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.SetPasswordRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.UpdateProfileRequestDTO;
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

    @Test
    void updateProfileShouldRequireHandleWhenEnablingPublicShelfAndRejectDuplicateHandle() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("reader@example.com");
        user.setName("Reader");

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateProfileRequestDTO publicWithoutHandle = new UpdateProfileRequestDTO();
        publicWithoutHandle.setName("Reader");
        publicWithoutHandle.setPublicShelf(true);

        ResponseStatusException badReq = assertThrows(
                ResponseStatusException.class,
                () -> authService.updateProfile(userId, publicWithoutHandle));
        assertEquals(HttpStatus.BAD_REQUEST, badReq.getStatusCode());

        when(userRepository.existsByHandleIgnoreCaseAndIdNot("taken", userId)).thenReturn(true);
        UpdateProfileRequestDTO duplicateHandle = new UpdateProfileRequestDTO();
        duplicateHandle.setName("Reader");
        duplicateHandle.setHandle("Taken");

        ResponseStatusException conflict = assertThrows(
                ResponseStatusException.class,
                () -> authService.updateProfile(userId, duplicateHandle));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());

        when(userRepository.existsByHandleIgnoreCaseAndIdNot("bruno", userId)).thenReturn(false);
        UpdateProfileRequestDTO valid = new UpdateProfileRequestDTO();
        valid.setName("Bruno");
        valid.setHandle("Bruno");
        valid.setBio("Leitor de ficção");
        valid.setPublicShelf(true);

        AuthProfileResponseDTO updated = authService.updateProfile(userId, valid);
        assertEquals("bruno", updated.getHandle());
        assertTrue(updated.isPublicShelf());
    }

    @Test
    void updateProfileShouldEnforce14DayHandleCooldownReservePreviousAndAllowRevert() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("reader@example.com");
        user.setName("Bruno");
        user.setHandle("bruno-inicial");

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        // Reserved system handle should fail
        UpdateProfileRequestDTO reservedReq = new UpdateProfileRequestDTO();
        reservedReq.setName("Bruno");
        reservedReq.setHandle("admin");
        ResponseStatusException reservedEx = assertThrows(
                ResponseStatusException.class,
                () -> authService.updateProfile(userId, reservedReq));
        assertEquals(HttpStatus.BAD_REQUEST, reservedEx.getStatusCode());

        // First change of an existing handle succeeds and reserves previous handle for 14 days
        UpdateProfileRequestDTO changeReq = new UpdateProfileRequestDTO();
        changeReq.setName("Bruno");
        changeReq.setHandle("bruno-novo");
        AuthProfileResponseDTO changed = authService.updateProfile(userId, changeReq);
        assertEquals("bruno-novo", changed.getHandle());
        assertEquals("bruno-inicial", changed.getPreviousHandle());
        assertNotNull(changed.getHandleChangeAvailableAt());

        // Immediate second change to another new handle is blocked by 14-day cooldown
        UpdateProfileRequestDTO secondChangeReq = new UpdateProfileRequestDTO();
        secondChangeReq.setName("Bruno");
        secondChangeReq.setHandle("bruno-terceiro");
        ResponseStatusException cooldownEx = assertThrows(
                ResponseStatusException.class,
                () -> authService.updateProfile(userId, secondChangeReq));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, cooldownEx.getStatusCode());

        // Reverting back to own reserved previous handle is allowed within 14 days
        UpdateProfileRequestDTO revertReq = new UpdateProfileRequestDTO();
        revertReq.setName("Bruno");
        revertReq.setHandle("bruno-inicial");
        AuthProfileResponseDTO reverted = authService.updateProfile(userId, revertReq);
        assertEquals("bruno-inicial", reverted.getHandle());
        assertEquals("bruno-novo", reverted.getPreviousHandle());
    }

    @Test
    void changePasswordShouldVerifyCurrentPassword() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("reader@example.com");
        user.setPasswordHash(passwordEncoder.encode("old-password"));

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        ChangePasswordRequestDTO wrong = new ChangePasswordRequestDTO();
        wrong.setCurrentPassword("wrong-old");
        wrong.setNewPassword("new-password-123");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.changePassword(userId, wrong));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());

        ChangePasswordRequestDTO valid = new ChangePasswordRequestDTO();
        valid.setCurrentPassword("old-password");
        valid.setNewPassword("new-password-123");
        authService.changePassword(userId, valid);

        assertTrue(passwordEncoder.matches("new-password-123", user.getPasswordHash()));
    }

    @Test
    void passwordResetShouldReturnNeutralMessageForUnknownEmailAndConfirmValidToken() {
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());
        PasswordResetRequestDTO unknownReq = new PasswordResetRequestDTO();
        unknownReq.setEmail("unknown@example.com");

        MagicLinkResponseDTO neutral = authService.requestPasswordReset(unknownReq);
        assertNotNull(neutral.getMessage());

        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("reader@example.com");
        MagicLinkToken token = new MagicLinkToken();
        token.setUser(user);
        token.setExpiresAt(Date.from(Instant.now().plusSeconds(300)));

        when(magicLinkTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(token));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(magicLinkTokenRepository.save(any(MagicLinkToken.class))).thenAnswer(inv -> inv.getArgument(0));

        PasswordResetConfirmRequestDTO confirm = new PasswordResetConfirmRequestDTO();
        confirm.setToken("reset-token");
        confirm.setNewPassword("brand-new-pass");

        AuthTokenResponseDTO result = authService.confirmPasswordReset(confirm);
        assertNotNull(result.getToken());
        assertNotNull(token.getUsedAt());
        assertTrue(passwordEncoder.matches("brand-new-pass", user.getPasswordHash()));
    }
}
