package io.github.brunoruandecastro.librian.service;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.user.UserStatsResponseDTO;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.BookRepository.BookStatsProjection;
import io.github.brunoruandecastro.librian.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BookRepository bookRepository;

    public UserService(UserRepository userRepository, BookRepository bookRepository) {
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
    }

    @Transactional(readOnly = true)
    public User getById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    @Transactional(readOnly = true)
    public UserStatsResponseDTO getStats(UUID userId) {
        User user = getById(userId);
        String joinDate = user.getCreatedAt()
                .toInstant()
                .atZone(ZoneOffset.UTC)
                .toLocalDate()
                .format(DateTimeFormatter.ISO_LOCAL_DATE);

        BookStatsProjection agg = bookRepository.aggregateStatsByUserId(userId);
        Double averageRating = agg != null ? agg.getAverageRating() : null;

        return new UserStatsResponseDTO(
                zeroIfNull(agg != null ? agg.getTotalBooks() : null),
                zeroIfNull(agg != null ? agg.getReadBooks() : null),
                zeroIfNull(agg != null ? agg.getReadingBooks() : null),
                zeroIfNull(agg != null ? agg.getOwnedBooks() : null),
                zeroIfNull(agg != null ? agg.getWishlistBooks() : null),
                zeroIfNull(agg != null ? agg.getDonatingBooks() : null),
                zeroIfNull(agg != null ? agg.getSellingBooks() : null),
                averageRating != null ? Math.round(averageRating * 10.0) / 10.0 : null,
                zeroIfNull(agg != null ? agg.getPagesRead() : null),
                joinDate);
    }

    private static long zeroIfNull(Long value) {
        return value != null ? value : 0L;
    }
}
