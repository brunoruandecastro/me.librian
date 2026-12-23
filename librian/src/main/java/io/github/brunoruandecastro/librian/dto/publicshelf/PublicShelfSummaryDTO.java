package io.github.brunoruandecastro.librian.dto.publicshelf;

import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class PublicShelfSummaryDTO {
    private UUID id;
    private String name;
    private String description;
    private int bookCount;
}
