package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.adapter.BookXlsxAdapter;
import io.github.brunoruandecastro.librian.dto.book.BookCreateRequestDTO;
import io.github.brunoruandecastro.librian.dto.book.BookReorderRequestDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.extensions.BookMapper;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import jakarta.validation.Validator;

class BookServiceSecurityTest {

    private BookRepository bookRepository;
    private BookMapper bookMapper;
    private UserService userService;
    private BookXlsxAdapter bookXlsxAdapter;
    private Validator validator;
    private ApplicationEventPublisher eventPublisher;
    private BookService bookService;

    @BeforeEach
    void setUp() {
        bookRepository = mock(BookRepository.class);
        bookMapper = mock(BookMapper.class);
        userService = mock(UserService.class);
        bookXlsxAdapter = mock(BookXlsxAdapter.class);
        validator = mock(Validator.class);
        eventPublisher = mock(ApplicationEventPublisher.class);
        bookService = new BookService(
                bookRepository, bookMapper, userService, bookXlsxAdapter, validator, eventPublisher);
    }

    @Test
    void shouldForbidAccessingUpdatingOrDeletingAnotherUsersBook() {
        UUID ownerId = UUID.randomUUID();
        UUID attackerId = UUID.randomUUID();
        UUID bookId = UUID.randomUUID();

        User owner = new User();
        owner.setId(ownerId);
        Book book = new Book();
        book.setId(bookId);
        book.setUser(owner);

        when(bookRepository.findById(bookId)).thenReturn(Optional.of(book));

        ResponseStatusException getEx = assertThrows(
                ResponseStatusException.class,
                () -> bookService.getBookById(bookId, attackerId));
        assertEquals(HttpStatus.FORBIDDEN, getEx.getStatusCode());

        ResponseStatusException updateEx = assertThrows(
                ResponseStatusException.class,
                () -> bookService.updateBook(bookId, attackerId, new BookCreateRequestDTO()));
        assertEquals(HttpStatus.FORBIDDEN, updateEx.getStatusCode());

        ResponseStatusException deleteEx = assertThrows(
                ResponseStatusException.class,
                () -> bookService.deleteBook(bookId, attackerId));
        assertEquals(HttpStatus.FORBIDDEN, deleteEx.getStatusCode());
    }

    @Test
    void shouldRejectOversizedXlsxUpload() {
        byte[] oversized = new byte[(int) BookService.MAX_IMPORT_FILE_BYTES + 1];
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "books.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                oversized);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> bookService.importBooksXlsx(file, UUID.randomUUID()));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, ex.getStatusCode());
    }

    @Test
    void shouldRejectXlsxExceedingMaxImportRows() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "books.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                new byte[] { 1, 2, 3 });

        List<BookXlsxAdapter.ParsedRow> tooManyRows = IntStream.range(0, BookService.MAX_IMPORT_ROWS + 1)
                .mapToObj(i -> new BookXlsxAdapter.ParsedRow(i + 4, new BookCreateRequestDTO()))
                .toList();
        when(bookXlsxAdapter.parseLenient(any()))
                .thenReturn(new BookXlsxAdapter.ParsedImport(tooManyRows, List.of()));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> bookService.importBooksXlsx(file, UUID.randomUUID()));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void reorderBooksShouldPersistPositionsAndForbidAnotherUsersBook() {
        UUID ownerId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        User owner = new User();
        owner.setId(ownerId);
        User other = new User();
        other.setId(otherId);

        Book b1 = new Book();
        b1.setId(UUID.randomUUID());
        b1.setUser(owner);
        Book b2 = new Book();
        b2.setId(UUID.randomUUID());
        b2.setUser(owner);

        when(bookRepository.findAllById(List.of(b2.getId(), b1.getId()))).thenReturn(List.of(b1, b2));
        BookReorderRequestDTO req = new BookReorderRequestDTO();
        req.setPlacements(List.of(
                new BookReorderRequestDTO.Placement(b2.getId(), 1, 0),
                new BookReorderRequestDTO.Placement(b1.getId(), 0, 2)));
        bookService.reorderBooks(req, ownerId);
        assertEquals(1, b2.getShelfRow());
        assertEquals(0, b2.getShelfPosition());
        assertEquals(0, b1.getShelfRow());
        assertEquals(2, b1.getShelfPosition());

        Book foreignBook = new Book();
        foreignBook.setId(UUID.randomUUID());
        foreignBook.setUser(other);
        when(bookRepository.findAllById(List.of(foreignBook.getId()))).thenReturn(List.of(foreignBook));
        BookReorderRequestDTO foreignReq = new BookReorderRequestDTO();
        foreignReq.setPlacements(List.of(new BookReorderRequestDTO.Placement(foreignBook.getId(), 0, 0)));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> bookService.reorderBooks(foreignReq, ownerId));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }
}
