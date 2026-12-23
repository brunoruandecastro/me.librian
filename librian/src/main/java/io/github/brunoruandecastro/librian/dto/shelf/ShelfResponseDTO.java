package io.github.brunoruandecastro.librian.dto.shelf;

import java.util.Date;
import java.util.List;
import java.util.UUID;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class ShelfResponseDTO {
    private UUID id;
    private String name;
    private String description;
    private boolean isPublic;
    private int bookCount;
    private List<UUID> bookIds;
    private Date createdAt;
    private Date updatedAt;
}
