package io.github.brunoruandecastro.librian.event;

import java.util.UUID;

public record BookEmbeddingEvent(UUID bookId, UUID userId) {
}
