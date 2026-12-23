package io.github.brunoruandecastro.librian.dto.book;

public record SemanticIndexStatusDTO(
        boolean aiEnabled,
        boolean providerAvailable,
        long totalBooks,
        long indexedBooks) {
}
