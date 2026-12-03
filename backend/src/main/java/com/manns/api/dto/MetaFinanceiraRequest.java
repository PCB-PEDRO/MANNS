package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record MetaFinanceiraRequest(
    @NotBlank(message = "O título da meta é obrigatório.")
    @Size(max = 100, message = "O título deve ter no máximo 100 caracteres.")
    String titulo,

    @NotNull(message = "O valor alvo é obrigatório.")
    @Positive(message = "O valor alvo deve ser maior que zero.")
    BigDecimal valorAlvo,

    @PositiveOrZero(message = "O valor atual não pode ser negativo.")
    BigDecimal valorAtual,

    @PositiveOrZero(message = "A taxa CDI não pode ser negativa.")
    BigDecimal taxaCdiPercentual,

    LocalDate dataLimite,

    @Size(max = 7, message = "A cor deve estar no formato hexadecimal (#RRGGBB).")
    String corHex
) {
}
