package io.github.brunoruandecastro.librian.dto.book;

public record SemanticBookMatchDTO(
        BookCreateResponseDTO book,
        double similarity) {
}
