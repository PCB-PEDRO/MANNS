package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record MultaBibliotecaRequest(
    UUID livroId,

    @NotNull(message = "O valor da multa é obrigatório.")
    @Positive(message = "O valor da multa deve ser maior que zero.")
    BigDecimal valor,

    @NotBlank(message = "A justificativa da multa é obrigatória.")
    @Size(max = 150, message = "A justificativa deve ter no máximo 150 caracteres.")
    String justificativa
) {
}
