package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record TransacaoResumoDto(
    UUID id,
    String tipo,
    BigDecimal valor,
    String descricao,
    LocalDate dataTransacao,
    String status,
    String categoriaNome,
    String categoriaCorHex,
    Integer numeroParcela,
    Integer totalParcelas
) {
}
