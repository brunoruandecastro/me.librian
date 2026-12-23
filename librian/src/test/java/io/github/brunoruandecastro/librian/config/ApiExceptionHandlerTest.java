package io.github.brunoruandecastro.librian.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

class ApiExceptionHandlerTest {

    private final ApiExceptionHandler handler = new ApiExceptionHandler();

    @AfterEach
    void tearDown() {
        MDC.clear();
    }

    @Test
    void shouldMapSpringAndDatabaseExceptionsToProperHttpStatusesWithRequestId() {
        MDC.put(RequestLoggingFilter.MDC_REQUEST_ID, "req-test-123");
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/books");

        ResponseEntity<Map<String, Object>> badJson = handler.handleUnreadableBody(
                new HttpMessageNotReadableException("bad json", new MockHttpInputMessage(new byte[0])),
                request);
        assertEquals(HttpStatus.BAD_REQUEST, badJson.getStatusCode());
        assertEquals("req-test-123", badJson.getBody().get("requestId"));
        assertEquals("/books", badJson.getBody().get("path"));

        ResponseEntity<Map<String, Object>> missingParam = handler.handleMissingParam(
                new MissingServletRequestParameterException("q", "String"),
                request);
        assertEquals(HttpStatus.BAD_REQUEST, missingParam.getStatusCode());

        ResponseEntity<Map<String, Object>> notFound = handler.handleNotFound(
                new NoResourceFoundException(HttpMethod.GET, "/unknown"),
                request);
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());

        ResponseEntity<Map<String, Object>> methodNotAllowed = handler.handleMethodNotAllowed(
                new HttpRequestMethodNotSupportedException("PATCH"),
                request);
        assertEquals(HttpStatus.METHOD_NOT_ALLOWED, methodNotAllowed.getStatusCode());

        ResponseEntity<Map<String, Object>> conflict = handler.handleDataIntegrity(
                new DataIntegrityViolationException("duplicate key"),
                request);
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());

        ResponseEntity<Map<String, Object>> tooLarge = handler.handleMaxUploadSize(
                new MaxUploadSizeExceededException(5_000_000L),
                request);
        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, tooLarge.getStatusCode());

        ResponseEntity<Map<String, Object>> customStatus = handler.handleResponseStatus(
                new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado"),
                request);
        assertEquals(HttpStatus.FORBIDDEN, customStatus.getStatusCode());
        assertEquals("Acesso negado", customStatus.getBody().get("message"));

        ResponseEntity<Map<String, Object>> unexpected = handler.handleUnexpected(
                new RuntimeException("sensitive db error"),
                request);
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, unexpected.getStatusCode());
        assertNotNull(unexpected.getBody().get("timestamp"));
        assertEquals("Erro interno ao processar a solicitação.", unexpected.getBody().get("message"));
    }
}
