package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ConsumoRuResponse(
    UUID id,
    UUID carteirinhaId,
    String tipoItem,
    BigDecimal valor,
    OffsetDateTime dataConsumo,
    BigDecimal saldoCarteirinhaAtual
) {
}
