package com.manns.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.util.UUID;

public record OrcamentoRequest(
    @NotNull(message = "A categoria é obrigatória.")
    UUID categoriaId,

    @NotNull(message = "O mês é obrigatório.")
    @Min(value = 1, message = "O mês deve ser entre 1 e 12.")
    @Max(value = 12, message = "O mês deve ser entre 1 e 12.")
    Integer mes,

    @NotNull(message = "O ano é obrigatório.")
    @Min(value = 2024, message = "O ano deve ser maior ou igual a 2024.")
    Integer ano,

    @NotNull(message = "O limite mensal é obrigatório.")
    @Positive(message = "O limite mensal deve ser maior que zero.")
    BigDecimal limiteMensal
) {
}
