package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CarteirinhaRuResponse(
    UUID id,
    BigDecimal saldoAtual,
    String matriculaRu,
    OffsetDateTime atualizadoEm
) {
}
