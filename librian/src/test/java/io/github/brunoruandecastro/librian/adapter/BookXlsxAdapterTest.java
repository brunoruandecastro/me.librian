package io.github.brunoruandecastro.librian.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.book.BookCreateRequestDTO;
import io.github.brunoruandecastro.librian.dto.book.BookCreateResponseDTO;
import io.github.brunoruandecastro.librian.enums.BookStatus;

class BookXlsxAdapterTest {

    private BookXlsxAdapter adapter;

    @BeforeEach
    void setUp() {
        adapter = new BookXlsxAdapter();
    }

    @Test
    void exportAndParseLenientShouldRoundTripBooks() {
        BookCreateResponseDTO book = new BookCreateResponseDTO();
        book.setTitle("Dom Casmurro");
        book.setAuthor("Machado de Assis");
        book.setIsbn("9788535914849");
        book.setPublisher("Companhia das Letras");
        book.setYear(1899);
        book.setDescription("Clássico da literatura brasileira");
        book.setCoverUrl("https://example.com/cover.jpg");
        book.setStatus(BookStatus.READ.name());
        book.setRating(5);
        book.setPages(256);
        book.setNotes("Excelente leitura");
        book.setGenre("Romance");
        book.setLanguage("pt");
        book.setReadDate(LocalDate.of(2025, 11, 20));

        byte[] xlsx = adapter.export(List.of(book));
        assertTrue(xlsx.length > 0);

        BookXlsxAdapter.ParsedImport parsed = adapter.parseLenient(xlsx);

        assertEquals(1, parsed.rows().size());
        assertTrue(parsed.errors().isEmpty());

        BookCreateRequestDTO imported = parsed.rows().get(0).book();
        assertEquals("Dom Casmurro", imported.getTitle());
        assertEquals("Machado de Assis", imported.getAuthor());
        assertEquals("9788535914849", imported.getIsbn());
        assertEquals(1899, imported.getYear());
        assertEquals(BookStatus.READ, imported.getStatus());
        assertEquals(5, imported.getRating());
        assertEquals(256, imported.getPages());
        assertEquals(LocalDate.of(2025, 11, 20), imported.getReadDate());
    }

    @Test
    void parseLenientShouldRejectInvalidBytes() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> adapter.parseLenient("not-an-xlsx".getBytes()));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void parseLenientShouldRejectEmptyContent() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> adapter.parseLenient(new byte[0]));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }
}
