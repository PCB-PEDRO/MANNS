package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record AtivoBolsaResponse(
    UUID id,
    String ticker,
    String nomeAtivo,
    String tipo,
    Integer quantidadeCotas,
    BigDecimal precoMedioCota,
    BigDecimal cotacaoAtual,
    BigDecimal proventoMensalCota,
    BigDecimal valorInvestido,
    BigDecimal valorAtual,
    BigDecimal lucroPrejuizo,
    BigDecimal rentabilidadePercentual,
    BigDecimal proventoMensalEstimado
) {
}
