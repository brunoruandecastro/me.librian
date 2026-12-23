package io.github.brunoruandecastro.librian.service;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.common.PageResponseDTO;
import io.github.brunoruandecastro.librian.dto.publicshelf.PublicBookDTO;
import io.github.brunoruandecastro.librian.dto.publicshelf.PublicProfileResponseDTO;
import io.github.brunoruandecastro.librian.dto.publicshelf.PublicShelfSummaryDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.enums.BookStatus;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;
import io.github.brunoruandecastro.librian.repository.UserRepository;
import io.github.brunoruandecastro.librian.repository.spec.BookSpecifications;

@Service
public class PublicShelfService {

    private final UserRepository userRepository;
    private final BookRepository bookRepository;
    private final ShelfRepository shelfRepository;
    private final UserService userService;

    public PublicShelfService(
            UserRepository userRepository,
            BookRepository bookRepository,
            ShelfRepository shelfRepository,
            UserService userService) {
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
        this.shelfRepository = shelfRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public PublicProfileResponseDTO getPublicProfile(String handle) {
        User user = findPublicUser(handle);
        List<PublicShelfSummaryDTO> shelves = shelfRepository
                .findByUserIdAndIsPublicTrueOrderByNameAsc(user.getId())
                .stream()
                .map(s -> new PublicShelfSummaryDTO(s.getId(), s.getName(), s.getDescription(), s.getBooks().size()))
                .toList();

        return new PublicProfileResponseDTO(
                user.getHandle(),
                user.getName(),
                user.getPicture(),
                user.getBio(),
                userService.getStats(user.getId()),
                shelves);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<PublicBookDTO> getPublicBooks(
            String handle,
            int page,
            int size,
            BookStatus status,
            UUID shelfId,
            String q) {
        User user = findPublicUser(handle);

        if (shelfId != null) {
            shelfRepository.findByIdAndUserIdAndIsPublicTrue(shelfId, user.getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prateleira pública não encontrada"));
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        String query = q != null && !q.isBlank() ? q.trim() : null;

        // Spring Data JPA 3.4+ não suporta NullHandling explícito em Criteria Queries (Specification);
        // no PostgreSQL, ordenação ASC já coloca valores NULL por último (NULLS LAST) por padrão.
        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(
                        Sort.Order.asc("shelfRow"),
                        Sort.Order.asc("shelfPosition"),
                        Sort.Order.desc("updatedAt")));
        Page<Book> result = bookRepository.findAll(
                BookSpecifications.searchFilter(user.getId(), status, shelfId, query),
                pageable);
        return PageResponseDTO.from(result.map(PublicBookDTO::from));
    }

    private User findPublicUser(String handle) {
        if (handle == null || handle.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Estante pública não encontrada");
        }
        return userRepository.findByHandleIgnoreCase(handle.trim())
                .filter(User::isPublicShelf)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Estante pública não encontrada"));
    }
}
