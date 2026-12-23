package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import io.github.brunoruandecastro.librian.dto.publicshelf.PublicProfileResponseDTO;
import io.github.brunoruandecastro.librian.dto.user.UserStatsResponseDTO;
import io.github.brunoruandecastro.librian.entity.Shelf;
import io.github.brunoruandecastro.librian.entity.User;
import io.github.brunoruandecastro.librian.repository.BookRepository;
import io.github.brunoruandecastro.librian.repository.ShelfRepository;
import io.github.brunoruandecastro.librian.repository.UserRepository;

class PublicShelfServiceTest {

    private UserRepository userRepository;
    private BookRepository bookRepository;
    private ShelfRepository shelfRepository;
    private UserService userService;
    private PublicShelfService publicShelfService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        bookRepository = mock(BookRepository.class);
        shelfRepository = mock(ShelfRepository.class);
        userService = mock(UserService.class);
        publicShelfService = new PublicShelfService(userRepository, bookRepository, shelfRepository, userService);
    }

    @Test
    void getPublicProfileShouldReturnNotFoundWhenShelfIsPrivate() {
        User privateUser = new User();
        privateUser.setId(UUID.randomUUID());
        privateUser.setHandle("bruno");
        privateUser.setPublicShelf(false);

        when(userRepository.findByHandleIgnoreCase("bruno")).thenReturn(Optional.of(privateUser));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> publicShelfService.getPublicProfile("bruno"));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void getPublicProfileShouldReturnProfileAndOnlyPublicShelves() {
        UUID userId = UUID.randomUUID();
        User publicUser = new User();
        publicUser.setId(userId);
        publicUser.setHandle("bruno");
        publicUser.setName("Bruno");
        publicUser.setBio("Minha estante");
        publicUser.setPublicShelf(true);

        Shelf publicShelf = new Shelf();
        publicShelf.setId(UUID.randomUUID());
        publicShelf.setName("Clássicos");
        publicShelf.setPublic(true);

        when(userRepository.findByHandleIgnoreCase("bruno")).thenReturn(Optional.of(publicUser));
        when(shelfRepository.findByUserIdAndIsPublicTrueOrderByNameAsc(userId)).thenReturn(List.of(publicShelf));
        when(userService.getStats(userId)).thenReturn(
                new UserStatsResponseDTO(5, 3, 1, 1, 0, 0, 0, 4.5, 900, "2026-01-01"));

        PublicProfileResponseDTO profile = publicShelfService.getPublicProfile("bruno");

        assertEquals("bruno", profile.getHandle());
        assertEquals("Bruno", profile.getName());
        assertEquals(1, profile.getShelves().size());
        assertEquals("Clássicos", profile.getShelves().get(0).getName());
    }

    @Test
    void getPublicBooksShouldRejectPrivateShelfId() {
        UUID userId = UUID.randomUUID();
        UUID privateShelfId = UUID.randomUUID();
        User publicUser = new User();
        publicUser.setId(userId);
        publicUser.setHandle("bruno");
        publicUser.setPublicShelf(true);

        when(userRepository.findByHandleIgnoreCase("bruno")).thenReturn(Optional.of(publicUser));
        when(shelfRepository.findByIdAndUserIdAndIsPublicTrue(privateShelfId, userId)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> publicShelfService.getPublicBooks("bruno", 0, 12, null, privateShelfId, null));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
