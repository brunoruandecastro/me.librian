package io.github.brunoruandecastro.librian.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.adapter.BookXlsxAdapter;
import io.github.brunoruandecastro.librian.dto.book.BookCreateRequestDTO;
import io.github.brunoruandecastro.librian.dto.book.BookCreateResponseDTO;
import io.github.brunoruandecastro.librian.dto.book.BookImportResultDTO;
import io.github.brunoruandecastro.librian.dto.book.BookReorderRequestDTO;
import io.github.brunoruandecastro.librian.dto.common.PageResponseDTO;
import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.enums.BookStatus;
import io.github.brunoruandecastro.librian.event.BookEmbeddingEvent;
import io.github.brunoruandecastro.librian.extensions.BookMapper;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.spec.BookSpecifications;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;

@Service
public class BookService {

    static final int MAX_IMPORT_ROWS = 1000;
    static final long MAX_IMPORT_FILE_BYTES = 5L * 1024 * 1024;

    private final BookRepository bookRepository;
    private final BookMapper bookMapper;
    private final UserService userService;
    private final BookXlsxAdapter bookXlsxAdapter;
    private final Validator validator;
    private final ApplicationEventPublisher eventPublisher;

    public BookService(
            BookRepository bookRepository,
            BookMapper bookMapper,
            UserService userService,
            BookXlsxAdapter bookXlsxAdapter,
            Validator validator,
            ApplicationEventPublisher eventPublisher) {
        this.bookRepository = bookRepository;
        this.bookMapper = bookMapper;
        this.userService = userService;
        this.bookXlsxAdapter = bookXlsxAdapter;
        this.validator = validator;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public BookCreateResponseDTO registerBook(BookCreateRequestDTO bookCreateRequestDTO, UUID userId) {
        User user = userService.getById(userId);
        Book book = bookMapper.toEntity(bookCreateRequestDTO);
        book.setUser(user);
        Book saved = bookRepository.save(book);
        eventPublisher.publishEvent(new BookEmbeddingEvent(saved.getId(), userId));
        return bookMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public BookCreateResponseDTO getBookById(UUID id, UUID userId) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));
        assertOwnership(book, userId);
        return bookMapper.toResponse(book);
    }

    @Transactional
    public BookCreateResponseDTO updateBook(UUID id, UUID userId, BookCreateRequestDTO request) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));
        assertOwnership(book, userId);
        bookMapper.apply(request, book);
        Book saved = bookRepository.save(book);
        eventPublisher.publishEvent(new BookEmbeddingEvent(saved.getId(), userId));
        return bookMapper.toResponse(saved);
    }

    @Transactional
    public void deleteBook(UUID id, UUID userId) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));
        assertOwnership(book, userId);
        bookRepository.delete(book);
    }

    @Transactional(readOnly = true)
    public List<BookCreateResponseDTO> getBooksByUser(UUID userId) {
        return bookRepository.findByUserId(userId).stream()
                .map(bookMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<BookCreateResponseDTO> getBooksPage(
            UUID userId,
            int page,
            int size,
            BookStatus status,
            UUID shelfId,
            String q) {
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
                BookSpecifications.searchFilter(userId, status, shelfId, query),
                pageable);
        return PageResponseDTO.from(result.map(bookMapper::toResponse));
    }

    @Transactional
    public void reorderBooks(BookReorderRequestDTO request, UUID userId) {
        List<BookReorderRequestDTO.Placement> placements = new ArrayList<>();
        if (request != null && request.getPlacements() != null && !request.getPlacements().isEmpty()) {
            placements.addAll(request.getPlacements());
        } else if (request != null && request.getBookIds() != null && !request.getBookIds().isEmpty()) {
            for (int i = 0; i < request.getBookIds().size(); i++) {
                placements.add(new BookReorderRequestDTO.Placement(request.getBookIds().get(i), 0, i));
            }
        }

        if (placements.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lista de livros para reordenar é obrigatória");
        }

        List<UUID> ids = placements.stream()
                .map(BookReorderRequestDTO.Placement::getBookId)
                .toList();
        List<Book> books = bookRepository.findAllById(ids);
        java.util.Map<UUID, Book> byId = new java.util.HashMap<>();
        for (Book book : books) {
            assertOwnership(book, userId);
            byId.put(book.getId(), book);
        }

        for (BookReorderRequestDTO.Placement placement : placements) {
            Book book = byId.get(placement.getBookId());
            if (book != null) {
                book.setShelfRow(placement.getShelfRow());
                book.setShelfPosition(placement.getShelfPosition());
            }
        }
        bookRepository.saveAll(byId.values());
    }

    @Transactional(readOnly = true)
    public byte[] exportBooksXlsx(UUID userId) {
        return bookXlsxAdapter.export(getBooksByUser(userId));
    }

    @Transactional
    public BookImportResultDTO importBooksXlsx(MultipartFile file, UUID userId) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Arquivo XLSX é obrigatório");
        }

        if (file.getSize() > MAX_IMPORT_FILE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Arquivo XLSX excede o limite de 5MB");
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (!filename.endsWith(".xlsx")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie um arquivo .xlsx");
        }

        byte[] content;
        try {
            content = file.getBytes();
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler o arquivo XLSX");
        }

        BookXlsxAdapter.ParsedImport parsed = bookXlsxAdapter.parseLenient(content);
        if (parsed.rows().size() > MAX_IMPORT_ROWS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A planilha excede o limite máximo de " + MAX_IMPORT_ROWS + " livros por importação");
        }

        User user = userService.getById(userId);
        BookImportResultDTO result = new BookImportResultDTO();
        result.setErrors(new ArrayList<>(parsed.errors().stream()
                .map(e -> new BookImportResultDTO.RowError(e.row(), e.message()))
                .toList()));

        for (BookXlsxAdapter.ParsedRow parsedRow : parsed.rows()) {
            BookCreateRequestDTO request = parsedRow.book();
            Set<ConstraintViolation<BookCreateRequestDTO>> violations = validator.validate(request);
            if (!violations.isEmpty()) {
                String message = violations.stream()
                        .map(ConstraintViolation::getMessage)
                        .collect(Collectors.joining("; "));
                result.getErrors().add(new BookImportResultDTO.RowError(parsedRow.row(), message));
                continue;
            }
            try {
                Book book = bookMapper.toEntity(request);
                book.setUser(user);
                Book saved = bookRepository.save(book);
                eventPublisher.publishEvent(new BookEmbeddingEvent(saved.getId(), userId));
                result.getBooks().add(bookMapper.toResponse(saved));
            } catch (RuntimeException ex) {
                String message = ex instanceof ResponseStatusException rse && rse.getReason() != null
                        ? rse.getReason()
                        : ex.getMessage();
                result.getErrors().add(new BookImportResultDTO.RowError(
                        parsedRow.row(),
                        message != null ? message : "Falha ao importar linha"));
            }
        }

        result.setImported(result.getBooks().size());
        result.setFailed(result.getErrors().size());
        return result;
    }

    private void assertOwnership(Book book, UUID userId) {
        if (book.getUser() == null || !book.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Book does not belong to user");
        }
    }
}
