package io.github.brunoruandecastro.librian.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.github.brunoruandecastro.librian.dto.suggestion.BookSuggestionDTO;
import io.github.brunoruandecastro.librian.dto.suggestion.google.GoogleImageLinks;
import io.github.brunoruandecastro.librian.dto.suggestion.google.GoogleIndustryIdentifier;
import io.github.brunoruandecastro.librian.dto.suggestion.google.GoogleVolumeInfo;
import io.github.brunoruandecastro.librian.dto.suggestion.google.GoogleVolumeItem;
import io.github.brunoruandecastro.librian.dto.suggestion.google.GoogleVolumesResponse;
import io.github.brunoruandecastro.librian.gateway.GoogleBooksGateway;

class BookSuggestionServiceTest {

    private GoogleBooksGateway gateway;
    private BookSuggestionService service;

    @BeforeEach
    void setUp() {
        gateway = mock(GoogleBooksGateway.class);
        service = new BookSuggestionService(gateway);
    }

    @Test
    void looksLikeIsbnShouldRecognizeIsbn10AndIsbn13() {
        assertTrue(BookSuggestionService.looksLikeIsbn("978-85-359-1484-9"));
        assertTrue(BookSuggestionService.looksLikeIsbn("9788535914849"));
        assertTrue(BookSuggestionService.looksLikeIsbn("0-306-40615-2"));
        assertTrue(BookSuggestionService.looksLikeIsbn("043942089X"));

        assertFalse(BookSuggestionService.looksLikeIsbn("Dom Casmurro"));
        assertFalse(BookSuggestionService.looksLikeIsbn("12345"));
        assertFalse(BookSuggestionService.looksLikeIsbn(""));
    }

    @Test
    void smartSearchShouldRouteIsbnToSearchByIsbnAndFreeTextToSearch() {
        GoogleVolumesResponse empty = new GoogleVolumesResponse();
        empty.setItems(List.of());
        when(gateway.searchByIsbn("978-8535914849")).thenReturn(empty);
        when(gateway.search("Machado de Assis")).thenReturn(empty);

        service.smartSearch("978-8535914849");
        verify(gateway).searchByIsbn("978-8535914849");

        service.smartSearch("Machado de Assis");
        verify(gateway).search("Machado de Assis");
    }

    @Test
    void toSuggestionShouldNormalizeFieldsAndPreferHttpsAndIsbn13() {
        GoogleVolumeItem item = new GoogleVolumeItem();
        item.setId("vol-1");

        GoogleVolumeInfo info = new GoogleVolumeInfo();
        info.setTitle("Clean Code");
        info.setAuthors(List.of("Robert C. Martin", "Co-Author"));
        info.setPublisher("Prentice Hall");
        info.setPublishedDate("2008-08-01");
        info.setDescription("<p>A <b>handbook</b> of agile&nbsp;software.</p>");
        info.setPageCount(464);
        info.setCategories(List.of("Computers"));
        info.setLanguage("en");

        GoogleImageLinks links = new GoogleImageLinks();
        links.setThumbnail("http://books.google.com/cover.jpg");
        info.setImageLinks(links);

        GoogleIndustryIdentifier id10 = new GoogleIndustryIdentifier();
        id10.setType("ISBN_10");
        id10.setIdentifier("0132350882");
        GoogleIndustryIdentifier id13 = new GoogleIndustryIdentifier();
        id13.setType("ISBN_13");
        id13.setIdentifier("978-0132350884");
        info.setIndustryIdentifiers(List.of(id10, id13));

        item.setVolumeInfo(info);

        BookSuggestionDTO dto = service.toSuggestion(item);

        assertEquals("vol-1", dto.getVolumeId());
        assertEquals("Robert C. Martin, Co-Author", dto.getAuthor());
        assertEquals(2008, dto.getYear());
        assertEquals("A handbook of agile software.", dto.getDescription());
        assertEquals("https://books.google.com/cover.jpg", dto.getCoverUrl());
        assertEquals("9780132350884", dto.getIsbn());
        assertEquals("0132350882", dto.getIsbn10());
        assertEquals("9780132350884", dto.getIsbn13());
        assertEquals("Computers", dto.getGenre());
    }
}
