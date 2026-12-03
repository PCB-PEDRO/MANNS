package com.manns.api.dto;

import java.util.UUID;

public record CategoriaResponse(
    UUID id,
    String nome,
    String tipo,
    String corHex,
    boolean padraoSistema
) {
}
