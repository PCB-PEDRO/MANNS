package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.List;

public record CarteiraInvestimentosResponse(
    List<AtivoBolsaResponse> ativos,
    BigDecimal totalInvestido,
    BigDecimal patrimonioAtual,
    BigDecimal lucroPrejuizoTotal,
    BigDecimal rentabilidadeTotalPercentual,
    BigDecimal proventoMensalTotal
) {
}
