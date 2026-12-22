package io.github.brunoruandecastro.librian.dto.book;

import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class BookReorderRequestDTO {

    @NotEmpty(message = "Lista de livros para reordenar é obrigatória")
    private List<UUID> bookIds;
}
