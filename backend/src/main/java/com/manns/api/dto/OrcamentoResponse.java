package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record OrcamentoResponse(
    UUID id,
    UUID categoriaId,
    String categoriaNome,
    String categoriaCorHex,
    Integer mes,
    Integer ano,
    BigDecimal limiteMensal,
    BigDecimal valorGasto,
    BigDecimal valorRestante,
    BigDecimal percentualUtilizado
) {
}
