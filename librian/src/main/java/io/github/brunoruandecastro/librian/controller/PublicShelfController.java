package io.github.brunoruandecastro.librian.controller;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.brunoruandecastro.librian.dto.common.PageResponseDTO;
import io.github.brunoruandecastro.librian.dto.publicshelf.PublicBookDTO;
import io.github.brunoruandecastro.librian.dto.publicshelf.PublicProfileResponseDTO;
import io.github.brunoruandecastro.librian.enums.BookStatus;
import io.github.brunoruandecastro.librian.service.PublicShelfService;

@RestController
@RequestMapping("/public/users")
public class PublicShelfController {

    private final PublicShelfService publicShelfService;

    public PublicShelfController(PublicShelfService publicShelfService) {
        this.publicShelfService = publicShelfService;
    }

    @GetMapping("/{handle}")
    public ResponseEntity<PublicProfileResponseDTO> getPublicProfile(@PathVariable String handle) {
        return ResponseEntity.ok(publicShelfService.getPublicProfile(handle));
    }

    @GetMapping("/{handle}/books")
    public ResponseEntity<PageResponseDTO<PublicBookDTO>> getPublicBooks(
            @PathVariable String handle,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(required = false) BookStatus status,
            @RequestParam(required = false) UUID shelfId,
            @RequestParam(required = false) String q) {
        return ResponseEntity.ok(
                publicShelfService.getPublicBooks(handle, page, size, status, shelfId, q));
    }
}
