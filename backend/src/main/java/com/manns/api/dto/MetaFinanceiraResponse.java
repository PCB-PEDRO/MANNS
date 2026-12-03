package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record MetaFinanceiraResponse(
    UUID id,
    String titulo,
    BigDecimal valorAlvo,
    BigDecimal valorAtual,
    BigDecimal taxaCdiPercentual,
    LocalDate dataLimite,
    String corHex,
    BigDecimal percentualConcluido,
    BigDecimal valorFaltante
) {
}
