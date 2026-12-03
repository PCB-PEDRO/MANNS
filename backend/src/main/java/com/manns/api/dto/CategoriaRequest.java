package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoriaRequest(
    @NotBlank(message = "O nome da categoria é obrigatório.")
    @Size(max = 50, message = "O nome da categoria deve ter no máximo 50 caracteres.")
    String nome,

    @NotBlank(message = "O tipo da categoria é obrigatório.")
    @Size(max = 10, message = "O tipo da categoria deve ter no máximo 10 caracteres.")
    String tipo,

    @Size(max = 7, message = "A cor deve estar no formato hexadecimal (#RRGGBB).")
    String corHex
) {
}
