package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
    int mes,
    int ano,
    BigDecimal saldoTotalContas,
    List<ContaResumoDto> contas,
    BigDecimal receitasMes,
    BigDecimal despesasMes,
    BigDecimal balancoMes,
    BigDecimal faturasAbertasTotal,
    List<FaturaResumoDto> faturasAbertas,
    List<OrcamentoResumoDto> orcamentosResumo,
    BigDecimal saldoRu,
    BibliotecaResumoDto bibliotecaResumo,
    List<TransacaoResumoDto> ultimasTransacoes
) {
}
