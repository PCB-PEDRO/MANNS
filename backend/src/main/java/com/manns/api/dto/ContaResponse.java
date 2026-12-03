package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record ContaResponse(
    UUID id,
    String nomeBanco,
    BigDecimal saldoDisponivel,
    String tipo,
    String corHex
) {
}
