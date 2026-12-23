package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.enums.BookStatus;

class BookEmbeddingDocumentBuilderTest {

    private final BookEmbeddingDocumentBuilder builder = new BookEmbeddingDocumentBuilder();

    @Test
    void shouldIncludeSemanticFieldsAndIgnoreVisualShelfPosition() {
        Book book = new Book();
        book.setTitle("Meditações");
        book.setAuthor("Marco Aurélio");
        book.setGenre("Filosofia");
        book.setStatus(BookStatus.READ);
        book.setRating(5);
        book.setNotes("Notas sobre disciplina e estoicismo prático.");
        book.setShelfRow(0);
        book.setShelfPosition(1);
        book.setSpineColor("#112233");

        BookEmbeddingDocumentBuilder.BuiltDocument first = builder.build(book, List.of("Clássicos", "Filosofia"));
        assertTrue(first.text().contains("Meditações"));
        assertTrue(first.text().contains("Marco Aurélio"));
        assertTrue(first.text().contains("Prateleiras: Clássicos, Filosofia"));
        assertTrue(first.text().contains("Notas sobre disciplina e estoicismo prático."));

        // Moving book on shelf or changing spine color must not alter contentHash
        book.setShelfRow(2);
        book.setShelfPosition(9);
        book.setSpineColor("#aabbcc");
        BookEmbeddingDocumentBuilder.BuiltDocument afterVisualChange = builder.build(
                book, List.of("Filosofia", "Clássicos"));
        assertEquals(first.contentHash(), afterVisualChange.contentHash());

        // Changing notes must change contentHash
        book.setNotes("Nova anotação sobre liderança estoica.");
        BookEmbeddingDocumentBuilder.BuiltDocument afterNotesChange = builder.build(
                book, List.of("Clássicos", "Filosofia"));
        assertNotEquals(first.contentHash(), afterNotesChange.contentHash());
    }
}
