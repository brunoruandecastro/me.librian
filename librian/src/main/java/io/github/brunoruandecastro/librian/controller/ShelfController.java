package io.github.brunoruandecastro.librian.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.brunoruandecastro.librian.config.SecurityUtils;
import io.github.brunoruandecastro.librian.dto.shelf.ShelfRequestDTO;
import io.github.brunoruandecastro.librian.dto.shelf.ShelfResponseDTO;
import io.github.brunoruandecastro.librian.service.ShelfService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/shelves")
public class ShelfController {

    private final ShelfService shelfService;

    public ShelfController(ShelfService shelfService) {
        this.shelfService = shelfService;
    }

    @GetMapping
    public ResponseEntity<List<ShelfResponseDTO>> listShelves() {
        return ResponseEntity.ok(shelfService.listShelves(SecurityUtils.currentUserId()));
    }

    @PostMapping
    public ResponseEntity<ShelfResponseDTO> createShelf(@Valid @RequestBody ShelfRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(shelfService.createShelf(SecurityUtils.currentUserId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ShelfResponseDTO> updateShelf(
            @PathVariable UUID id,
            @Valid @RequestBody ShelfRequestDTO request) {
        return ResponseEntity.ok(shelfService.updateShelf(id, SecurityUtils.currentUserId(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteShelf(@PathVariable UUID id) {
        shelfService.deleteShelf(id, SecurityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/books/{bookId}")
    public ResponseEntity<ShelfResponseDTO> addBookToShelf(
            @PathVariable UUID id,
            @PathVariable UUID bookId) {
        return ResponseEntity.ok(shelfService.addBookToShelf(id, bookId, SecurityUtils.currentUserId()));
    }

    @DeleteMapping("/{id}/books/{bookId}")
    public ResponseEntity<ShelfResponseDTO> removeBookFromShelf(
            @PathVariable UUID id,
            @PathVariable UUID bookId) {
        return ResponseEntity.ok(shelfService.removeBookFromShelf(id, bookId, SecurityUtils.currentUserId()));
    }
}
