package com.manns.api.dto;

import java.math.BigDecimal;

public record BibliotecaResumoDto(
    long livrosEmprestados,
    long livrosAtrasados,
    long totalLivrosAtivos,
    BigDecimal totalMultasPendentes
) {
}
