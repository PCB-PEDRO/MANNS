package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record TransacaoResponse(
    UUID id,
    UUID contaId,
    String contaNomeBanco,
    UUID cartaoCreditoId,
    String cartaoNome,
    UUID faturaId,
    UUID categoriaId,
    String categoriaNome,
    String categoriaCorHex,
    UUID compraParceladaId,
    String tipo,
    BigDecimal valor,
    String descricao,
    Integer numeroParcela,
    Integer totalParcelas,
    LocalDate dataTransacao,
    String status,
    OffsetDateTime criadoEm
) {
}
