package com.manns.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.util.UUID;

public record RecargaRuRequest(
    @NotNull(message = "A conta bancária de origem é obrigatória.")
    UUID contaOrigemId,

    @NotNull(message = "O valor da recarga é obrigatório.")
    @Positive(message = "O valor da recarga deve ser maior que zero.")
    BigDecimal valor
) {
}
