package io.github.brunoruandecastro.librian.dto.publicshelf;

import java.time.LocalDate;
import java.util.UUID;

import io.github.brunoruandecastro.librian.entity.Book;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class PublicBookDTO {
    private UUID id;
    private String title;
    private String author;
    private String publisher;
    private Integer year;
    private String isbn;
    private String status;
    private String description;
    private String coverUrl;
    private String spineColor;
    private String bindingMaterial;
    private Integer shelfRow;
    private Integer shelfPosition;
    private Integer rating;
    private Integer pages;
    private String genre;
    private String language;
    private LocalDate readDate;

    public static PublicBookDTO from(Book book) {
        return new PublicBookDTO(
                book.getId(),
                book.getTitle(),
                book.getAuthor(),
                book.getPublisher(),
                book.getYear(),
                book.getIsbn(),
                book.getStatus() != null ? book.getStatus().name() : null,
                book.getDescription(),
                book.getCoverUrl(),
                book.getSpineColor(),
                book.getBindingMaterial(),
                book.getShelfRow(),
                book.getShelfPosition(),
                book.getRating(),
                book.getPages(),
                book.getGenre(),
                book.getLanguage(),
                book.getReadDate());
    }
}
