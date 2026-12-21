package io.github.brunoruandecastro.librian.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.HexFormat;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import io.github.brunoruandecastro.librian.config.JwtService;
import io.github.brunoruandecastro.librian.dto.auth.AuthProfileResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.AuthTokenResponseDTO;
import io.github.brunoruandecastro.librian.dto.auth.ChangePasswordRequestDTO;
import io.github.brunoruandecastro.librian.dto.auth.MagicLinkRequestDTO;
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

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    static final long HANDLE_COOLDOWN_DAYS = 14L;
    private static final Set<String> RESERVED_HANDLES = Set.of(
            "admin", "administrator", "api", "auth", "book", "books", "config",
            "help", "home", "librian", "login", "logout", "me", "privacy",
            "profile", "public", "register", "root", "search", "settings",
            "shelf", "shelves", "signup", "support", "system", "terms", "u",
            "user", "users");

    private final UserRepository userRepository;
    private final MagicLinkTokenRepository magicLinkTokenRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final MagicLinkMailService magicLinkMailService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${librian.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${librian.magic-link.expiration-minutes:30}")
    private long magicLinkExpirationMinutes;

    public AuthService(
            UserRepository userRepository,
            MagicLinkTokenRepository magicLinkTokenRepository,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            MagicLinkMailService magicLinkMailService) {
        this.userRepository = userRepository;
        this.magicLinkTokenRepository = magicLinkTokenRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.magicLinkMailService = magicLinkMailService;
    }

    @Transactional
    public MagicLinkResponseDTO requestMagicLink(MagicLinkRequestDTO request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email).orElseGet(() -> {
            User created = new User();
            created.setEmail(email);
            created.setName(request.getName() != null && !request.getName().isBlank()
                    ? request.getName().trim()
                    : email.split("@")[0]);
            created.setEmailVerified(false);
            return userRepository.save(created);
        });

        if (request.getName() != null && !request.getName().isBlank()
                && (user.getName() == null || user.getName().isBlank())) {
            user.setName(request.getName().trim());
            userRepository.save(user);
        }

        String rawToken = generateRawToken();
        MagicLinkToken token = new MagicLinkToken();
        token.setUser(user);
        token.setTokenHash(hashToken(rawToken));
        token.setExpiresAt(Date.from(Instant.now().plusSeconds(magicLinkExpirationMinutes * 60)));
        magicLinkTokenRepository.save(token);

        String magicLinkUrl = UriComponentsBuilder
                .fromUriString(frontendUrl)
                .path("/auth/callback")
                .queryParam("token", rawToken)
                .build()
                .toUriString();

        magicLinkMailService.sendMagicLink(email, magicLinkUrl);

        return new MagicLinkResponseDTO(
                "Se o email existir ou for válido, enviamos um link de acesso.",
                magicLinkMailService.isExposeInResponse() ? magicLinkUrl : null);
    }

    @Transactional
    public MagicLinkVerifyResponseDTO verifyMagicLink(String rawToken) {
        MagicLinkToken token = magicLinkTokenRepository.findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Link inválido"));

        if (token.isUsed() || token.isExpired()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Link expirado ou já utilizado");
        }

        User user = token.getUser();
        user.setEmailVerified(true);
        token.setUsedAt(new Date());
        userRepository.save(user);
        magicLinkTokenRepository.save(token);

        if (user.hasPassword()) {
            String jwt = jwtService.generateToken(user.getId(), user.getEmail());
            return new MagicLinkVerifyResponseDTO(
                    user.getEmail(),
                    true,
                    true,
                    false,
                    null,
                    jwt,
                    toProfile(user));
        }

        String setupToken = jwtService.generateSetupToken(user.getId(), user.getEmail());
        return new MagicLinkVerifyResponseDTO(
                user.getEmail(),
                true,
                false,
                true,
                setupToken,
                null,
                toProfile(user));
    }

    @Transactional
    public AuthTokenResponseDTO setPassword(SetPasswordRequestDTO request) {
        if (!jwtService.isValidSetupToken(request.getSetupToken())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Token de configuração inválido ou expirado");
        }

        UUID userId = jwtService.extractUserId(request.getSetupToken());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Email ainda não confirmado");
        }

        if (user.hasPassword()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Senha já definida para esta conta");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);

        String jwt = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthTokenResponseDTO(jwt, toProfile(user));
    }

    @Transactional(readOnly = true)
    public AuthTokenResponseDTO loginWithPassword(PasswordLoginRequestDTO request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas"));

        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Confirme seu email pelo magic link antes de usar senha");
        }

        if (!user.hasPassword()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Defina uma senha após confirmar o email pelo magic link");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas");
        }

        String jwt = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthTokenResponseDTO(jwt, toProfile(user));
    }

    @Transactional(readOnly = true)
    public AuthProfileResponseDTO getProfile(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toProfile(user);
    }

    @Transactional
    public AuthProfileResponseDTO updateProfile(UUID userId, UpdateProfileRequestDTO request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        user.setName(request.getName().trim());
        user.setPicture(blankToNull(request.getPicture()));
        user.setBio(blankToNull(request.getBio()));

        String currentHandle = user.getHandle();
        String normalizedHandle = normalizeHandle(request.getHandle());
        boolean handleChanged = !Objects.equals(
                currentHandle != null ? currentHandle.toLowerCase() : null,
                normalizedHandle);

        if (handleChanged) {
            Date now = new Date();
            if (normalizedHandle != null) {
                if (RESERVED_HANDLES.contains(normalizedHandle)) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Este handle é reservado pelo sistema");
                }
                if (userRepository.existsByHandleIgnoreCaseAndIdNot(normalizedHandle, userId)
                        || userRepository.existsByPreviousHandleIgnoreCaseAndPreviousHandleReservedUntilAfterAndIdNot(
                                normalizedHandle, now, userId)) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Este handle já está em uso ou temporariamente reservado");
                }
            }

            if (currentHandle != null) {
                boolean isRevertingToReservedPrevious = normalizedHandle != null
                        && user.getPreviousHandle() != null
                        && normalizedHandle.equalsIgnoreCase(user.getPreviousHandle())
                        && user.getPreviousHandleReservedUntil() != null
                        && user.getPreviousHandleReservedUntil().after(now);

                if (!isRevertingToReservedPrevious && user.getHandleChangedAt() != null) {
                    Instant availableAt = user.getHandleChangedAt().toInstant()
                            .plus(Duration.ofDays(HANDLE_COOLDOWN_DAYS));
                    if (availableAt.isAfter(now.toInstant())) {
                        String formattedDate = availableAt.atZone(ZoneOffset.UTC)
                                .toLocalDate()
                                .format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
                        throw new ResponseStatusException(
                                HttpStatus.TOO_MANY_REQUESTS,
                                "Você só pode alterar seu handle novamente a partir de " + formattedDate);
                    }
                }

                user.setPreviousHandle(currentHandle);
                user.setPreviousHandleReservedUntil(
                        Date.from(now.toInstant().plus(Duration.ofDays(HANDLE_COOLDOWN_DAYS))));
                user.setHandleChangedAt(now);
            }

            user.setHandle(normalizedHandle);
        }

        boolean wantsPublic = request.getPublicShelf() != null ? request.getPublicShelf() : user.isPublicShelf();
        if (wantsPublic && user.getHandle() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Defina um handle antes de tornar sua estante pública");
        }
        user.setPublicShelf(wantsPublic);

        return toProfile(userRepository.save(user));
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequestDTO request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (user.hasPassword()) {
            if (request.getCurrentPassword() == null
                    || !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Senha atual incorreta");
            }
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public MagicLinkResponseDTO requestPasswordReset(PasswordResetRequestDTO request) {
        String email = request.getEmail().trim().toLowerCase();
        String neutralMessage = "Se o email existir, enviamos um link para redefinir sua senha.";

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return new MagicLinkResponseDTO(neutralMessage, null);
        }

        String rawToken = generateRawToken();
        MagicLinkToken token = new MagicLinkToken();
        token.setUser(user);
        token.setTokenHash(hashToken(rawToken));
        token.setExpiresAt(Date.from(Instant.now().plusSeconds(magicLinkExpirationMinutes * 60)));
        magicLinkTokenRepository.save(token);

        String resetUrl = UriComponentsBuilder
                .fromUriString(frontendUrl)
                .path("/auth/reset-password")
                .queryParam("token", rawToken)
                .build()
                .toUriString();

        magicLinkMailService.sendPasswordReset(email, resetUrl);

        return new MagicLinkResponseDTO(
                neutralMessage,
                magicLinkMailService.isExposeInResponse() ? resetUrl : null);
    }

    @Transactional
    public AuthTokenResponseDTO confirmPasswordReset(PasswordResetConfirmRequestDTO request) {
        MagicLinkToken token = magicLinkTokenRepository.findByTokenHash(hashToken(request.getToken()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Link de redefinição inválido"));

        if (token.isUsed() || token.isExpired()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Link expirado ou já utilizado");
        }

        User user = token.getUser();
        user.setEmailVerified(true);
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        token.setUsedAt(new Date());
        userRepository.save(user);
        magicLinkTokenRepository.save(token);

        String jwt = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthTokenResponseDTO(jwt, toProfile(user));
    }

    @Scheduled(fixedDelayString = "${librian.magic-link.cleanup-interval-ms:3600000}")
    @Transactional
    public void purgeExpiredMagicLinks() {
        int removed = magicLinkTokenRepository.deleteExpiredOrUsed(new Date());
        if (removed > 0) {
            log.info("Removed {} expired or used magic link tokens", removed);
        }
    }

    private AuthProfileResponseDTO toProfile(User user) {
        Date now = new Date();
        Date handleChangeAvailableAt = null;
        if (user.getHandleChangedAt() != null) {
            Instant available = user.getHandleChangedAt().toInstant()
                    .plus(Duration.ofDays(HANDLE_COOLDOWN_DAYS));
            if (available.isAfter(now.toInstant())) {
                handleChangeAvailableAt = Date.from(available);
            }
        }
        String reservedPreviousHandle = user.getPreviousHandle() != null
                && user.getPreviousHandleReservedUntil() != null
                && user.getPreviousHandleReservedUntil().after(now)
                        ? user.getPreviousHandle()
                        : null;

        return new AuthProfileResponseDTO(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPicture(),
                user.isEmailVerified(),
                user.hasPassword(),
                user.getHandle(),
                user.getBio(),
                user.isPublicShelf(),
                handleChangeAvailableAt,
                reservedPreviousHandle);
    }

    private static String normalizeHandle(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim().toLowerCase();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String generateRawToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (Exception e) {
            throw new IllegalStateException("Unable to hash magic link token", e);
        }
    }
}
