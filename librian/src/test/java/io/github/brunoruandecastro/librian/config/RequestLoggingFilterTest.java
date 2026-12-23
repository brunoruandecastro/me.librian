package io.github.brunoruandecastro.librian.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RequestLoggingFilterTest {

    @Test
    void shouldPropagateRequestIdInMdcAndHeaderAndClearMdcAfterwards() throws Exception {
        RequestLoggingFilter filter = new RequestLoggingFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/books");
        req.addHeader(RequestLoggingFilter.REQUEST_ID_HEADER, "trace-abc-99");
        MockHttpServletResponse res = new MockHttpServletResponse();

        AtomicReference<String> mdcInsideChain = new AtomicReference<>();
        filter.doFilter(req, res, (request, response) -> {
            mdcInsideChain.set(MDC.get(RequestLoggingFilter.MDC_REQUEST_ID));
            ((MockHttpServletResponse) response).setStatus(200);
        });

        assertEquals("trace-abc-99", mdcInsideChain.get());
        assertEquals("trace-abc-99", res.getHeader(RequestLoggingFilter.REQUEST_ID_HEADER));
        assertNull(MDC.get(RequestLoggingFilter.MDC_REQUEST_ID));
    }

    @Test
    void shouldGenerateRequestIdWhenHeaderMissing() throws Exception {
        RequestLoggingFilter filter = new RequestLoggingFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/books");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, (request, response) -> ((MockHttpServletResponse) response).setStatus(200));

        String generated = res.getHeader(RequestLoggingFilter.REQUEST_ID_HEADER);
        assertNotNull(generated);
        assertEquals(12, generated.length());
        assertNull(MDC.get(RequestLoggingFilter.MDC_REQUEST_ID));
    }
}
