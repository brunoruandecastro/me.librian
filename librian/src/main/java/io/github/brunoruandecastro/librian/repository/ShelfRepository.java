package io.github.brunoruandecastro.librian.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.brunoruandecastro.librian.entity.Shelf;

public interface ShelfRepository extends JpaRepository<Shelf, UUID> {

    @Query("select s.name from Shelf s join s.books b where b.id = :bookId order by s.name asc")
    List<String> findShelfNamesByBookId(@Param("bookId") UUID bookId);

    @EntityGraph(attributePaths = "books")
    List<Shelf> findByUserIdOrderByNameAsc(UUID userId);

    @EntityGraph(attributePaths = "books")
    List<Shelf> findByUserIdAndIsPublicTrueOrderByNameAsc(UUID userId);

    @EntityGraph(attributePaths = "books")
    Optional<Shelf> findByIdAndUserId(UUID id, UUID userId);

    @EntityGraph(attributePaths = "books")
    Optional<Shelf> findByIdAndUserIdAndIsPublicTrue(UUID id, UUID userId);

    boolean existsByUserIdAndNameIgnoreCase(UUID userId, String name);

    boolean existsByUserIdAndNameIgnoreCaseAndIdNot(UUID userId, String name, UUID id);
}
