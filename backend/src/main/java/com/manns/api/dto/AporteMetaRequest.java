package com.manns.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.util.UUID;

public record AporteMetaRequest(
    @NotNull(message = "O valor do aporte é obrigatório.")
    @Positive(message = "O valor do aporte deve ser maior que zero.")
    BigDecimal valor,

    UUID contaId
) {
}
