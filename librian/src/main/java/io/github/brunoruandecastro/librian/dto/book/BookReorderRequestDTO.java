package io.github.brunoruandecastro.librian.dto.book;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class BookReorderRequestDTO {

    /** Formato detalhado: salva prateleira (shelfRow) e posição (shelfPosition) de cada livro. */
    @Valid
    private List<Placement> placements;

    /** Formato legado (lista linear): tratado como shelfRow = 0, shelfPosition = 0..n-1. */
    private List<UUID> bookIds;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Placement {
        @NotNull
        private UUID bookId;

        @NotNull
        @Min(0)
        private Integer shelfRow;

        @NotNull
        @Min(0)
        private Integer shelfPosition;
    }
}
