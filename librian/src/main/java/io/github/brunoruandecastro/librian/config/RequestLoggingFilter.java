package io.github.brunoruandecastro.librian.config;

import java.io.IOException;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Propaga/gera X-Request-Id, popula o MDC do SLF4J (requestId, method, path)
 * e registra um log estruturado ao final de cada requisição HTTP.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestLoggingFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String MDC_REQUEST_ID = "requestId";
    public static final String MDC_USER_ID = "userId";
    public static final String MDC_METHOD = "method";
    public static final String MDC_PATH = "path";

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String requestId = resolveRequestId(request);
        String method = request.getMethod();
        String path = request.getRequestURI();
        long startNanos = System.nanoTime();

        MDC.put(MDC_REQUEST_ID, requestId);
        MDC.put(MDC_METHOD, method);
        MDC.put(MDC_PATH, path);
        response.setHeader(REQUEST_ID_HEADER, requestId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
            int status = response.getStatus();
            if (!"/actuator/health".equals(path)) {
                if (status >= 500) {
                    log.error("http_request method={} path={} status={} durationMs={}", method, path, status, durationMs);
                } else if (status >= 400) {
                    log.warn("http_request method={} path={} status={} durationMs={}", method, path, status, durationMs);
                } else {
                    log.info("http_request method={} path={} status={} durationMs={}", method, path, status, durationMs);
                }
            }
            MDC.clear();
        }
    }

    private String resolveRequestId(HttpServletRequest request) {
        String incoming = request.getHeader(REQUEST_ID_HEADER);
        if (incoming != null && !incoming.isBlank() && incoming.length() <= 64) {
            return incoming.trim().replaceAll("[^a-zA-Z0-9._-]", "");
        }
        return UUID.randomUUID().toString().substring(0, 12);
    }
}
