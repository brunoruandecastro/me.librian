package io.github.brunoruandecastro.librian.repository.spec;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.github.brunoruandecastro.librian.enums.BookStatus;

class BookSpecificationsTest {

    @Test
    void optionalSpecificationsShouldReturnNullWhenFilterIsAbsent() {
        assertNull(BookSpecifications.hasStatus(null));
        assertNull(BookSpecifications.inShelf(UUID.randomUUID(), null));
        assertNull(BookSpecifications.matchesQuery(null));
        assertNull(BookSpecifications.matchesQuery("   "));
    }

    @Test
    void specificationsShouldBeCreatedWhenFiltersAreProvided() {
        UUID userId = UUID.randomUUID();
        UUID shelfId = UUID.randomUUID();

        assertNotNull(BookSpecifications.byUser(userId));
        assertNotNull(BookSpecifications.hasStatus(BookStatus.READING));
        assertNotNull(BookSpecifications.inShelf(userId, shelfId));
        assertNotNull(BookSpecifications.matchesQuery("Duna"));
        assertNotNull(BookSpecifications.searchFilter(userId, BookStatus.READ, shelfId, "Machado"));
        assertNotNull(BookSpecifications.searchFilter(userId, null, null, null));
    }
}
