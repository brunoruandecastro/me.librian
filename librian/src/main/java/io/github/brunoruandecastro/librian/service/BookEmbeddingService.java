package io.github.brunoruandecastro.librian.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.book.SemanticBookMatchDTO;
import io.github.brunoruandecastro.librian.dto.book.SemanticIndexStatusDTO;
import io.github.brunoruandecastro.librian.dto.book.SemanticReindexResultDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.extensions.BookMapper;
import io.github.brunoruandecastro.librian.repository.BookEmbeddingRepository;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;

@Service
public class BookEmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(BookEmbeddingService.class);

    private final BookRepository bookRepository;
    private final ShelfRepository shelfRepository;
    private final BookEmbeddingRepository bookEmbeddingRepository;
    private final BookEmbeddingDocumentBuilder documentBuilder;
    private final BookMapper bookMapper;
    private final ObjectProvider<EmbeddingModel> embeddingModelProvider;
    private final boolean aiEnabled;
    private final int expectedDimensions;
    private final int defaultLimit;
    private final int maxLimit;
    private final double minSimilarity;

    public BookEmbeddingService(
            BookRepository bookRepository,
            ShelfRepository shelfRepository,
            BookEmbeddingRepository bookEmbeddingRepository,
            BookEmbeddingDocumentBuilder documentBuilder,
            BookMapper bookMapper,
            ObjectProvider<EmbeddingModel> embeddingModelProvider,
            @Value("${librian.ai.enabled:true}") boolean aiEnabled,
            @Value("${librian.ai.embedding.dimensions:768}") int expectedDimensions,
            @Value("${librian.ai.semantic-search.default-limit:8}") int defaultLimit,
            @Value("${librian.ai.semantic-search.max-limit:20}") int maxLimit,
            @Value("${librian.ai.semantic-search.min-similarity:0.25}") double minSimilarity) {
        this.bookRepository = bookRepository;
        this.shelfRepository = shelfRepository;
        this.bookEmbeddingRepository = bookEmbeddingRepository;
        this.documentBuilder = documentBuilder;
        this.bookMapper = bookMapper;
        this.embeddingModelProvider = embeddingModelProvider;
        this.aiEnabled = aiEnabled;
        this.expectedDimensions = expectedDimensions;
        this.defaultLimit = defaultLimit;
        this.maxLimit = maxLimit;
        this.minSimilarity = minSimilarity;
    }

    public IndexOutcome indexBook(UUID bookId) {
        if (!aiEnabled) {
            return IndexOutcome.SKIPPED;
        }
        EmbeddingModel embeddingModel = embeddingModelProvider.getIfAvailable();
        if (embeddingModel == null) {
            log.debug("EmbeddingModel indisponível; pulando indexação do livro {}", bookId);
            return IndexOutcome.SKIPPED;
        }

        Optional<Book> maybeBook = bookRepository.findById(bookId);
        if (maybeBook.isEmpty()) {
            return IndexOutcome.SKIPPED;
        }

        Book book = maybeBook.get();
        if (book.getUser() == null) {
            return IndexOutcome.SKIPPED;
        }

        List<String> shelfNames = shelfRepository.findShelfNamesByBookId(bookId);
        BookEmbeddingDocumentBuilder.BuiltDocument doc = documentBuilder.build(book, shelfNames);
        if (doc.text().isBlank()) {
            return IndexOutcome.SKIPPED;
        }

        Optional<String> existingHash = bookEmbeddingRepository.findContentHashByBookId(bookId);
        if (existingHash.isPresent() && existingHash.get().equals(doc.contentHash())) {
            return IndexOutcome.SKIPPED;
        }

        try {
            float[] vector = embedAndValidate(embeddingModel, doc.text());
            bookEmbeddingRepository.upsert(
                    book.getId(),
                    book.getUser().getId(),
                    doc.contentHash(),
                    doc.text(),
                    vector);
            return IndexOutcome.INDEXED;
        } catch (RuntimeException ex) {
            log.warn("Falha ao indexar embedding do livro {}: {}", bookId, ex.getMessage());
            return IndexOutcome.FAILED;
        }
    }

    public SemanticReindexResultDTO reindexUserBooks(UUID userId) {
        requireEmbeddingModel();
        List<Book> books = bookRepository.findByUserId(userId);
        int indexed = 0;
        int skipped = 0;
        int failed = 0;

        for (Book book : books) {
            IndexOutcome outcome = indexBook(book.getId());
            switch (outcome) {
                case INDEXED -> indexed++;
                case SKIPPED -> skipped++;
                case FAILED -> failed++;
            }
        }
        return new SemanticReindexResultDTO(books.size(), indexed, skipped, failed);
    }

    @Transactional(readOnly = true)
    public List<SemanticBookMatchDTO> semanticSearch(UUID userId, String query, Integer limit) {
        if (query == null || query.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um termo para busca inteligente");
        }

        EmbeddingModel embeddingModel = requireEmbeddingModel();
        int safeLimit = limit == null
                ? defaultLimit
                : Math.min(Math.max(limit, 1), maxLimit);

        float[] queryVector;
        try {
            queryVector = embedAndValidate(embeddingModel, query.trim());
        } catch (RuntimeException ex) {
            log.warn("Falha ao gerar embedding da consulta semântica: {}", ex.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Serviço de IA indisponível no momento. Verifique se o Ollama ou Gemini está configurado.");
        }

        List<BookEmbeddingRepository.BookSimilarityMatch> matches = bookEmbeddingRepository
                .findSimilarByUser(userId, queryVector, safeLimit, minSimilarity);
        if (matches.isEmpty()) {
            return List.of();
        }

        List<UUID> bookIds = matches.stream()
                .map(BookEmbeddingRepository.BookSimilarityMatch::bookId)
                .toList();
        Map<UUID, Book> booksById = bookRepository.findAllById(bookIds).stream()
                .filter(book -> book.getUser() != null && userId.equals(book.getUser().getId()))
                .collect(Collectors.toMap(Book::getId, Function.identity()));

        List<SemanticBookMatchDTO> response = new ArrayList<>(matches.size());
        for (BookEmbeddingRepository.BookSimilarityMatch match : matches) {
            Book book = booksById.get(match.bookId());
            if (book != null) {
                double roundedSimilarity = Math.round(match.similarity() * 1000.0) / 1000.0;
                response.add(new SemanticBookMatchDTO(bookMapper.toResponse(book), roundedSimilarity));
            }
        }
        return response;
    }

    @Transactional(readOnly = true)
    public SemanticIndexStatusDTO getIndexStatus(UUID userId) {
        boolean providerAvailable = embeddingModelProvider.getIfAvailable() != null;
        long totalBooks = bookRepository.countByUserId(userId);
        long indexedBooks = bookEmbeddingRepository.countByUserId(userId);
        return new SemanticIndexStatusDTO(aiEnabled, providerAvailable, totalBooks, indexedBooks);
    }

    private EmbeddingModel requireEmbeddingModel() {
        if (!aiEnabled) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Busca inteligente está desabilitada neste ambiente");
        }
        EmbeddingModel embeddingModel = embeddingModelProvider.getIfAvailable();
        if (embeddingModel == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Nenhum provedor de embeddings configurado (Ollama ou Gemini)");
        }
        return embeddingModel;
    }

    private float[] embedAndValidate(EmbeddingModel embeddingModel, String text) {
        float[] vector = embeddingModel.embed(text);
        if (vector == null || vector.length != expectedDimensions) {
            int actual = vector == null ? 0 : vector.length;
            throw new IllegalStateException(
                    "Dimensão de embedding inválida: esperado " + expectedDimensions + ", recebido " + actual);
        }
        return vector;
    }

    public enum IndexOutcome {
        INDEXED,
        SKIPPED,
        FAILED
    }
}
