package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CriarCarteirinhaRuRequest(
    @NotBlank(message = "A matrícula do RU é obrigatória.")
    @Size(max = 30, message = "A matrícula do RU deve ter no máximo 30 caracteres.")
    String matriculaRu
) {
}
