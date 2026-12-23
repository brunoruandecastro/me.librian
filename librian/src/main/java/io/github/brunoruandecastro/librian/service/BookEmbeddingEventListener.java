package io.github.brunoruandecastro.librian.service;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import io.github.brunoruandecastro.librian.config.AsyncConfig;
import io.github.brunoruandecastro.librian.event.BookEmbeddingEvent;

@Component
public class BookEmbeddingEventListener {

    private final BookEmbeddingService bookEmbeddingService;

    public BookEmbeddingEventListener(BookEmbeddingService bookEmbeddingService) {
        this.bookEmbeddingService = bookEmbeddingService;
    }

    @Async(AsyncConfig.AI_EMBEDDING_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onBookEmbeddingEvent(BookEmbeddingEvent event) {
        if (event == null || event.bookId() == null) {
            return;
        }
        bookEmbeddingService.indexBook(event.bookId());
    }
}
