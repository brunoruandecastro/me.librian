package io.github.brunoruandecastro.librian.repository.spec;

import java.util.Locale;
import java.util.UUID;

import org.springframework.data.jpa.domain.Specification;

import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.entity.Shelf;
import io.github.brunoruandecastro.librian.enums.BookStatus;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

/**
 * Specifications reutilizáveis para consultas dinâmicas de {@link Book}.
 * Filtros nulos ou em branco retornam {@code null} e são omitidos do SQL gerado.
 */
public final class BookSpecifications {

    private BookSpecifications() {
    }

    public static Specification<Book> byUser(UUID userId) {
        return (root, query, cb) -> cb.equal(root.get("user").get("id"), userId);
    }

    public static Specification<Book> hasStatus(BookStatus status) {
        if (status == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    public static Specification<Book> inShelf(UUID userId, UUID shelfId) {
        if (shelfId == null) {
            return null;
        }
        return (root, query, cb) -> {
            Subquery<UUID> subquery = query.subquery(UUID.class);
            Root<Shelf> shelfRoot = subquery.from(Shelf.class);
            Join<Shelf, Book> shelfBooks = shelfRoot.join("books");
            subquery.select(shelfRoot.get("id"))
                    .where(
                            cb.equal(shelfRoot.get("id"), shelfId),
                            cb.equal(shelfRoot.get("user").get("id"), userId),
                            cb.equal(shelfBooks.get("id"), root.get("id")));
            return cb.exists(subquery);
        };
    }

    public static Specification<Book> matchesQuery(String rawQuery) {
        if (rawQuery == null || rawQuery.isBlank()) {
            return null;
        }
        String pattern = "%" + rawQuery.trim().toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(root.get("author")), pattern),
                cb.like(cb.lower(cb.coalesce(root.get("publisher"), "")), pattern),
                cb.like(cb.lower(cb.coalesce(root.get("isbn"), "")), pattern));
    }

    public static Specification<Book> searchFilter(UUID userId, BookStatus status, UUID shelfId, String q) {
        return Specification.where(byUser(userId))
                .and(hasStatus(status))
                .and(inShelf(userId, shelfId))
                .and(matchesQuery(q));
    }
}
