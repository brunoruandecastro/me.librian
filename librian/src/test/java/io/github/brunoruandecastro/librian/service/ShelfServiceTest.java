package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.shelf.ShelfRequestDTO;
import io.github.brunoruandecastro.librian.dto.shelf.ShelfResponseDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.Shelf;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;

class ShelfServiceTest {

    private ShelfRepository shelfRepository;
    private BookRepository bookRepository;
    private UserService userService;
    private ApplicationEventPublisher eventPublisher;
    private ShelfService shelfService;

    @BeforeEach
    void setUp() {
        shelfRepository = mock(ShelfRepository.class);
        bookRepository = mock(BookRepository.class);
        userService = mock(UserService.class);
        eventPublisher = mock(ApplicationEventPublisher.class);
        shelfService = new ShelfService(shelfRepository, bookRepository, userService, eventPublisher);
    }

    @Test
    void createShelfShouldRejectDuplicateName() {
        UUID userId = UUID.randomUUID();
        when(shelfRepository.existsByUserIdAndNameIgnoreCase(userId, "Favoritos")).thenReturn(true);

        ShelfRequestDTO req = new ShelfRequestDTO();
        req.setName("Favoritos");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> shelfService.createShelf(userId, req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void addBookToShelfShouldForbidAnotherUsersBook() {
        UUID userId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID shelfId = UUID.randomUUID();
        UUID bookId = UUID.randomUUID();

        Shelf shelf = new Shelf();
        shelf.setId(shelfId);

        User otherUser = new User();
        otherUser.setId(otherUserId);
        Book book = new Book();
        book.setId(bookId);
        book.setUser(otherUser);

        when(shelfRepository.findByIdAndUserId(shelfId, userId)).thenReturn(Optional.of(shelf));
        when(bookRepository.findById(bookId)).thenReturn(Optional.of(book));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> shelfService.addBookToShelf(shelfId, bookId, userId));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void addAndRemoveBookShouldUpdateShelfBookIds() {
        UUID userId = UUID.randomUUID();
        UUID shelfId = UUID.randomUUID();
        UUID bookId = UUID.randomUUID();

        User owner = new User();
        owner.setId(userId);
        Shelf shelf = new Shelf();
        shelf.setId(shelfId);
        shelf.setName("Sci-Fi");
        shelf.setUser(owner);

        Book book = new Book();
        book.setId(bookId);
        book.setUser(owner);

        when(shelfRepository.findByIdAndUserId(shelfId, userId)).thenReturn(Optional.of(shelf));
        when(bookRepository.findById(bookId)).thenReturn(Optional.of(book));
        when(shelfRepository.save(any(Shelf.class))).thenAnswer(inv -> inv.getArgument(0));

        ShelfResponseDTO added = shelfService.addBookToShelf(shelfId, bookId, userId);
        assertEquals(1, added.getBookCount());
        assertEquals(bookId, added.getBookIds().get(0));

        ShelfResponseDTO removed = shelfService.removeBookFromShelf(shelfId, bookId, userId);
        assertEquals(0, removed.getBookCount());
    }
}
