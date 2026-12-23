package io.github.brunoruandecastro.librian.dto.book;

public record SemanticReindexResultDTO(
        int totalBooks,
        int indexed,
        int skipped,
        int failed) {
}
