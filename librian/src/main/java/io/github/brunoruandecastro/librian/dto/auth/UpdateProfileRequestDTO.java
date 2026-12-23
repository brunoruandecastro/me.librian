package io.github.brunoruandecastro.librian.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UpdateProfileRequestDTO {

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 120, message = "Nome deve ter no máximo 120 caracteres")
    private String name;

    @Size(max = 1024, message = "URL da foto deve ter no máximo 1024 caracteres")
    @Pattern(regexp = "^$|^(http|https)://.*$", message = "URL da foto deve começar com http:// ou https://")
    private String picture;

    @Pattern(
            regexp = "^$|^[a-zA-Z0-9][a-zA-Z0-9_-]{2,39}$",
            message = "Handle deve ter entre 3 e 40 caracteres (letras, números, hífen ou underscore)")
    private String handle;

    @Size(max = 500, message = "Bio deve ter no máximo 500 caracteres")
    private String bio;

    private Boolean publicShelf;
}
