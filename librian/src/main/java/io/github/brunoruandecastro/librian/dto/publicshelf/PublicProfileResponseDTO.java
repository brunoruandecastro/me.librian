package io.github.brunoruandecastro.librian.dto.publicshelf;

import java.util.List;

import io.github.brunoruandecastro.librian.dto.user.UserStatsResponseDTO;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class PublicProfileResponseDTO {
    private String handle;
    private String name;
    private String picture;
    private String bio;
    private UserStatsResponseDTO stats;
    private List<PublicShelfSummaryDTO> shelves;
}
