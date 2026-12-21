package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.github.brunoruandecastro.librian.dto.user.UserStatsResponseDTO;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.BookRepository.BookStatsProjection;
import io.github.brunoruandecastro.librian.repository.UserRepository;

class UserServiceTest {

    private UserRepository userRepository;
    private BookRepository bookRepository;
    private UserService userService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        bookRepository = mock(BookRepository.class);
        userService = new UserService(userRepository, bookRepository);
    }

    @Test
    void getStatsShouldUseSingleAggregateQueryAndRoundAverage() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setCreatedAt(Date.from(Instant.parse("2026-01-15T12:00:00Z")));

        BookStatsProjection projection = mock(BookStatsProjection.class);
        when(projection.getTotalBooks()).thenReturn(10L);
        when(projection.getReadBooks()).thenReturn(4L);
        when(projection.getReadingBooks()).thenReturn(2L);
        when(projection.getOwnedBooks()).thenReturn(2L);
        when(projection.getWishlistBooks()).thenReturn(1L);
        when(projection.getDonatingBooks()).thenReturn(1L);
        when(projection.getSellingBooks()).thenReturn(0L);
        when(projection.getAverageRating()).thenReturn(4.26);
        when(projection.getPagesRead()).thenReturn(1280L);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(bookRepository.aggregateStatsByUserId(userId)).thenReturn(projection);

        UserStatsResponseDTO stats = userService.getStats(userId);

        assertEquals(10L, stats.getTotalBooks());
        assertEquals(4L, stats.getReadBooks());
        assertEquals(2L, stats.getReadingBooks());
        assertEquals(4.3, stats.getAverageRating());
        assertEquals(1280L, stats.getPagesRead());
        assertEquals("2026-01-15", stats.getJoinDate());
        verify(bookRepository, times(1)).aggregateStatsByUserId(userId);
    }

    @Test
    void getStatsShouldHandleEmptyLibraryGracefully() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setCreatedAt(Date.from(Instant.parse("2026-02-01T00:00:00Z")));

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(bookRepository.aggregateStatsByUserId(userId)).thenReturn(null);

        UserStatsResponseDTO stats = userService.getStats(userId);

        assertEquals(0L, stats.getTotalBooks());
        assertEquals(0L, stats.getPagesRead());
        assertNull(stats.getAverageRating());
    }
}
