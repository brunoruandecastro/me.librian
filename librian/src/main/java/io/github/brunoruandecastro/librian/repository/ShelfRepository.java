package io.github.brunoruandecastro.librian.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.brunoruandecastro.librian.entity.Shelf;

public interface ShelfRepository extends JpaRepository<Shelf, UUID> {
    List<Shelf> findByUserIdOrderByNameAsc(UUID userId);

    List<Shelf> findByUserIdAndIsPublicTrueOrderByNameAsc(UUID userId);

    Optional<Shelf> findByIdAndUserId(UUID id, UUID userId);

    Optional<Shelf> findByIdAndUserIdAndIsPublicTrue(UUID id, UUID userId);

    boolean existsByUserIdAndNameIgnoreCase(UUID userId, String name);

    boolean existsByUserIdAndNameIgnoreCaseAndIdNot(UUID userId, String name, UUID id);
}
