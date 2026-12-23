package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.book.BookCreateResponseDTO;
import io.github.brunoruandecastro.librian.dto.book.SemanticBookMatchDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.extensions.BookMapper;
import io.github.brunoruandecastro.librian.repository.BookEmbeddingRepository;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;

class BookEmbeddingServiceTest {

    private BookRepository bookRepository;
    private ShelfRepository shelfRepository;
    private BookEmbeddingRepository bookEmbeddingRepository;
    private BookEmbeddingDocumentBuilder documentBuilder;
    private BookMapper bookMapper;
    private ObjectProvider<EmbeddingModel> embeddingModelProvider;
    private EmbeddingModel embeddingModel;
    private BookEmbeddingService service;

    @SuppressWarnings("unchecked")
    @BeforeEach
    void setUp() {
        bookRepository = mock(BookRepository.class);
        shelfRepository = mock(ShelfRepository.class);
        bookEmbeddingRepository = mock(BookEmbeddingRepository.class);
        documentBuilder = new BookEmbeddingDocumentBuilder();
        bookMapper = mock(BookMapper.class);
        embeddingModelProvider = mock(ObjectProvider.class);
        embeddingModel = mock(EmbeddingModel.class);
        when(embeddingModelProvider.getIfAvailable()).thenReturn(embeddingModel);

        service = new BookEmbeddingService(
                bookRepository,
                shelfRepository,
                bookEmbeddingRepository,
                documentBuilder,
                bookMapper,
                embeddingModelProvider,
                true,
                3,
                8,
                20,
                0.25);
    }

    @Test
    void indexBookShouldSkipWhenContentHashMatchesExisting() {
        UUID userId = UUID.randomUUID();
        UUID bookId = UUID.randomUUID();
        Book book = sampleBook(bookId, userId, "Duna");

        when(bookRepository.findById(bookId)).thenReturn(Optional.of(book));
        when(shelfRepository.findShelfNamesByBookId(bookId)).thenReturn(List.of("Sci-Fi"));
        String expectedHash = documentBuilder.build(book, List.of("Sci-Fi")).contentHash();
        when(bookEmbeddingRepository.findContentHashByBookId(bookId)).thenReturn(Optional.of(expectedHash));

        BookEmbeddingService.IndexOutcome outcome = service.indexBook(bookId);

        assertEquals(BookEmbeddingService.IndexOutcome.SKIPPED, outcome);
        verify(embeddingModel, never()).embed(any(String.class));
        verify(bookEmbeddingRepository, never()).upsert(any(), any(), any(), any(), any());
    }

    @Test
    void indexBookShouldEmbedAndUpsertWhenNewOrChanged() {
        UUID userId = UUID.randomUUID();
        UUID bookId = UUID.randomUUID();
        Book book = sampleBook(bookId, userId, "Arquitetura Limpa");

        when(bookRepository.findById(bookId)).thenReturn(Optional.of(book));
        when(shelfRepository.findShelfNamesByBookId(bookId)).thenReturn(List.of());
        when(bookEmbeddingRepository.findContentHashByBookId(bookId)).thenReturn(Optional.empty());
        when(embeddingModel.embed(any(String.class))).thenReturn(new float[] { 0.1f, 0.2f, 0.3f });

        BookEmbeddingService.IndexOutcome outcome = service.indexBook(bookId);

        assertEquals(BookEmbeddingService.IndexOutcome.INDEXED, outcome);
        verify(bookEmbeddingRepository).upsert(eq(bookId), eq(userId), any(), any(), any());
    }

    @Test
    void semanticSearchShouldPreserveSimilarityOrderAndFilterByOwner() {
        UUID userId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID book1Id = UUID.randomUUID();
        UUID book2Id = UUID.randomUUID();
        UUID foreignBookId = UUID.randomUUID();

        Book book1 = sampleBook(book1Id, userId, "Meditações");
        Book book2 = sampleBook(book2Id, userId, "Cartas de um Estoico");
        Book foreign = sampleBook(foreignBookId, otherUserId, "Outro Livro");

        when(embeddingModel.embed("filosofia estoica")).thenReturn(new float[] { 0.5f, 0.5f, 0.5f });
        when(bookEmbeddingRepository.findSimilarByUser(eq(userId), any(), anyInt(), anyDouble()))
                .thenReturn(List.of(
                        new BookEmbeddingRepository.BookSimilarityMatch(book2Id, 0.9123),
                        new BookEmbeddingRepository.BookSimilarityMatch(foreignBookId, 0.85),
                        new BookEmbeddingRepository.BookSimilarityMatch(book1Id, 0.7456)));
        when(bookRepository.findAllById(List.of(book2Id, foreignBookId, book1Id)))
                .thenReturn(List.of(book1, foreign, book2));

        BookCreateResponseDTO dto1 = new BookCreateResponseDTO();
        dto1.setId(book1Id);
        dto1.setTitle("Meditações");
        BookCreateResponseDTO dto2 = new BookCreateResponseDTO();
        dto2.setId(book2Id);
        dto2.setTitle("Cartas de um Estoico");
        when(bookMapper.toResponse(book1)).thenReturn(dto1);
        when(bookMapper.toResponse(book2)).thenReturn(dto2);

        List<SemanticBookMatchDTO> results = service.semanticSearch(userId, "filosofia estoica", 5);

        assertEquals(2, results.size());
        assertEquals(book2Id, results.get(0).book().getId());
        assertEquals(0.912, results.get(0).similarity());
        assertEquals(book1Id, results.get(1).book().getId());
        assertEquals(0.746, results.get(1).similarity());
    }

    @Test
    void semanticSearchShouldRejectBlankQueryAndUnavailableProvider() {
        UUID userId = UUID.randomUUID();
        ResponseStatusException blankEx = assertThrows(
                ResponseStatusException.class,
                () -> service.semanticSearch(userId, "   ", 5));
        assertEquals(HttpStatus.BAD_REQUEST, blankEx.getStatusCode());

        when(embeddingModelProvider.getIfAvailable()).thenReturn(null);
        ResponseStatusException unavailableEx = assertThrows(
                ResponseStatusException.class,
                () -> service.semanticSearch(userId, "estoicismo", 5));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, unavailableEx.getStatusCode());
    }

    private Book sampleBook(UUID bookId, UUID userId, String title) {
        User user = new User();
        user.setId(userId);
        Book book = new Book();
        book.setId(bookId);
        book.setUser(user);
        book.setTitle(title);
        book.setAuthor("Autor Exemplo");
        return book;
    }
}
