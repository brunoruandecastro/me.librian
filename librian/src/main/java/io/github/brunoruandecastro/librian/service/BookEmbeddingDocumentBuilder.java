package io.github.brunoruandecastro.librian.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.enums.BookStatus;

@Component
public class BookEmbeddingDocumentBuilder {

    public BuiltDocument build(Book book, List<String> shelfNames) {
        StringBuilder sb = new StringBuilder();
        appendField(sb, "Título", book.getTitle());
        appendField(sb, "Autor", book.getAuthor());
        appendField(sb, "Gênero", book.getGenre());
        if (book.getYear() != null) {
            appendField(sb, "Ano", String.valueOf(book.getYear()));
        }
        appendField(sb, "Editora", book.getPublisher());
        appendField(sb, "Idioma", book.getLanguage());
        if (book.getStatus() != null) {
            appendField(sb, "Status", formatStatus(book.getStatus()));
        }
        if (book.getRating() != null) {
            appendField(sb, "Avaliação", book.getRating() + "/5");
        }
        if (shelfNames != null && !shelfNames.isEmpty()) {
            String shelves = shelfNames.stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .sorted(String.CASE_INSENSITIVE_ORDER)
                    .collect(Collectors.joining(", "));
            appendField(sb, "Prateleiras", shelves);
        }
        appendField(sb, "Sinopse", book.getDescription());
        appendField(sb, "Anotações pessoais", book.getNotes());

        String text = sb.toString().trim();
        return new BuiltDocument(text, sha256(text));
    }

    private void appendField(StringBuilder sb, String label, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        if (!sb.isEmpty()) {
            sb.append('\n');
        }
        sb.append(label).append(": ").append(value.trim());
    }

    private String formatStatus(BookStatus status) {
        return switch (status) {
            case READ -> "Lido";
            case READING -> "Lendo";
            case PAUSED_READING -> "Leitura pausada";
            case OWNED -> "Na estante (não lido)";
            case WISHLIST -> "Quero ler";
            case DONATING -> "Para doação";
            case SELLING -> "À venda";
        };
    }

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm not available", ex);
        }
    }

    public record BuiltDocument(String text, String contentHash) {
    }
}
