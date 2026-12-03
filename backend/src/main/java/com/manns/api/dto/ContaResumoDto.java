package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record ContaResumoDto(
    UUID id,
    String nomeBanco,
    BigDecimal saldoDisponivel,
    String tipo,
    String corHex
) {
}
