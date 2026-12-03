package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ConsumoRuRequest(
    @NotBlank(message = "O tipo do item consumido é obrigatório.")
    @Size(max = 50, message = "O tipo do item deve ter no máximo 50 caracteres.")
    String tipoItem,

    @NotNull(message = "O valor do consumo é obrigatório.")
    @Positive(message = "O valor do consumo deve ser maior que zero.")
    BigDecimal valor
) {
}
