package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record OrcamentoResumoDto(
    UUID id,
    UUID categoriaId,
    String categoriaNome,
    String categoriaCorHex,
    Integer mes,
    Integer ano,
    BigDecimal limiteMensal,
    BigDecimal gastoReal,
    BigDecimal restante
) {
}
