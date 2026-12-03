package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record TransacaoFixaResponse(
    UUID id,
    UUID categoriaId,
    String categoriaNome,
    String categoriaCorHex,
    String tipo,
    String descricao,
    BigDecimal valorMensal,
    Integer diaVencimento,
    Boolean ativa,
    OffsetDateTime criadoEm
) {
}
