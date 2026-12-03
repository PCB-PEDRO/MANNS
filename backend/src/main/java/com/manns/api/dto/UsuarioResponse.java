package com.manns.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UsuarioResponse(
    UUID id,
    String nome,
    String email,
    String universidade,
    String curso,
    String semestre,
    String matriculaRa,
    String tema,
    OffsetDateTime criadoEm
) {
}
