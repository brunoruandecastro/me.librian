package io.github.brunoruandecastro.librian.service;

import java.util.List;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.shelf.ShelfRequestDTO;
import io.github.brunoruandecastro.librian.dto.shelf.ShelfResponseDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.Shelf;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.event.BookEmbeddingEvent;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;

@Service
public class ShelfService {

    private final ShelfRepository shelfRepository;
    private final BookRepository bookRepository;
    private final UserService userService;
    private final ApplicationEventPublisher eventPublisher;

    public ShelfService(
            ShelfRepository shelfRepository,
            BookRepository bookRepository,
            UserService userService,
            ApplicationEventPublisher eventPublisher) {
        this.shelfRepository = shelfRepository;
        this.bookRepository = bookRepository;
        this.userService = userService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<ShelfResponseDTO> listShelves(UUID userId) {
        return shelfRepository.findByUserIdOrderByNameAsc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ShelfResponseDTO createShelf(UUID userId, ShelfRequestDTO request) {
        String name = request.getName().trim();
        if (shelfRepository.existsByUserIdAndNameIgnoreCase(userId, name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma prateleira com esse nome");
        }

        User user = userService.getById(userId);
        Shelf shelf = new Shelf();
        shelf.setUser(user);
        shelf.setName(name);
        shelf.setDescription(blankToNull(request.getDescription()));
        shelf.setPublic(request.getIsPublic() != null ? request.getIsPublic() : true);
        return toResponse(shelfRepository.save(shelf));
    }

    @Transactional
    public ShelfResponseDTO updateShelf(UUID shelfId, UUID userId, ShelfRequestDTO request) {
        Shelf shelf = getOwnedShelf(shelfId, userId);
        String name = request.getName().trim();
        if (shelfRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, name, shelfId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma prateleira com esse nome");
        }

        shelf.setName(name);
        shelf.setDescription(blankToNull(request.getDescription()));
        if (request.getIsPublic() != null) {
            shelf.setPublic(request.getIsPublic());
        }
        return toResponse(shelfRepository.save(shelf));
    }

    @Transactional
    public void deleteShelf(UUID shelfId, UUID userId) {
        Shelf shelf = getOwnedShelf(shelfId, userId);
        shelfRepository.delete(shelf);
    }

    @Transactional
    public ShelfResponseDTO addBookToShelf(UUID shelfId, UUID bookId, UUID userId) {
        Shelf shelf = getOwnedShelf(shelfId, userId);
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado"));
        if (book.getUser() == null || !book.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Book does not belong to user");
        }

        shelf.getBooks().add(book);
        Shelf saved = shelfRepository.save(shelf);
        eventPublisher.publishEvent(new BookEmbeddingEvent(bookId, userId));
        return toResponse(saved);
    }

    @Transactional
    public ShelfResponseDTO removeBookFromShelf(UUID shelfId, UUID bookId, UUID userId) {
        Shelf shelf = getOwnedShelf(shelfId, userId);
        shelf.getBooks().removeIf(b -> b.getId().equals(bookId));
        Shelf saved = shelfRepository.save(shelf);
        eventPublisher.publishEvent(new BookEmbeddingEvent(bookId, userId));
        return toResponse(saved);
    }

    private Shelf getOwnedShelf(UUID shelfId, UUID userId) {
        return shelfRepository.findByIdAndUserId(shelfId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prateleira não encontrada"));
    }

    private ShelfResponseDTO toResponse(Shelf shelf) {
        List<UUID> bookIds = shelf.getBooks().stream()
                .map(Book::getId)
                .toList();
        return new ShelfResponseDTO(
                shelf.getId(),
                shelf.getName(),
                shelf.getDescription(),
                shelf.isPublic(),
                bookIds.size(),
                bookIds,
                shelf.getCreatedAt(),
                shelf.getUpdatedAt());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
