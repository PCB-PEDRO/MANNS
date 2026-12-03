package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record FaturaDetalheResponse(
    UUID id,
    UUID cartaoId,
    String nomeCartao,
    String bandeira,
    String corHex,
    BigDecimal limiteTotal,
    Integer mes,
    Integer ano,
    BigDecimal valorTotal,
    String status,
    Integer diaFechamento,
    Integer diaVencimento,
    List<TransacaoResponse> transacoes
) {
}
