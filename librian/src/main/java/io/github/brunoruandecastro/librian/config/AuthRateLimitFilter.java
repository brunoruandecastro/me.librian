package io.github.brunoruandecastro.librian.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Rate limiter em memória por IP para endpoints sensíveis de autenticação
 * (/auth/magic-link e /auth/login), mitigando spam de email e força bruta.
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_TRACKED_KEYS = 10_000;

    private final int magicLinkMaxRequests;
    private final int loginMaxRequests;
    private final long windowMs;
    private final Clock clock;
    private final Map<String, Deque<Long>> requestLog = new ConcurrentHashMap<>();

    @Autowired
    public AuthRateLimitFilter(
            @Value("${librian.rate-limit.magic-link-max-requests:5}") int magicLinkMaxRequests,
            @Value("${librian.rate-limit.login-max-requests:10}") int loginMaxRequests,
            @Value("${librian.rate-limit.window-ms:60000}") long windowMs) {
        this(magicLinkMaxRequests, loginMaxRequests, windowMs, Clock.systemUTC());
    }

    AuthRateLimitFilter(int magicLinkMaxRequests, int loginMaxRequests, long windowMs, Clock clock) {
        this.magicLinkMaxRequests = magicLinkMaxRequests;
        this.loginMaxRequests = loginMaxRequests;
        this.windowMs = windowMs;
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (!HttpMethod.POST.matches(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        Integer limit = resolveLimit(path);
        if (limit == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String key = path + ":" + extractClientIp(request);
        long now = clock.millis();
        long retryAfterSeconds = checkAndRecord(key, limit, now);

        if (retryAfterSeconds > 0) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                    "{\"status\":429,\"error\":\"Too Many Requests\","
                            + "\"message\":\"Muitas tentativas. Aguarde alguns instantes antes de tentar novamente.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Integer resolveLimit(String path) {
        if ("/auth/magic-link".equals(path) || "/auth/password-reset/request".equals(path)) {
            return magicLinkMaxRequests;
        }
        if ("/auth/login".equals(path)) {
            return loginMaxRequests;
        }
        return null;
    }

    private long checkAndRecord(String key, int maxRequests, long now) {
        if (requestLog.size() > MAX_TRACKED_KEYS) {
            requestLog.clear();
        }
        Deque<Long> timestamps = requestLog.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            long cutoff = now - windowMs;
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                long oldest = timestamps.peekFirst();
                long remainingMs = Math.max(1000L, (oldest + windowMs) - now);
                return (remainingMs + 999L) / 1000L;
            }
            timestamps.addLast(now);
            return 0L;
        }
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
