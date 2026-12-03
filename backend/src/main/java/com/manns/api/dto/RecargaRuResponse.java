package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RecargaRuResponse(
    UUID id,
    UUID carteirinhaId,
    UUID contaOrigemId,
    String contaOrigemNome,
    BigDecimal valor,
    OffsetDateTime dataRecarga,
    BigDecimal saldoCarteirinhaAtual
) {
}
