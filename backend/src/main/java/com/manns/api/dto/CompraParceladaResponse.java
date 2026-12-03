package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record CompraParceladaResponse(
    UUID id,
    UUID cartaoCreditoId,
    String cartaoNome,
    UUID categoriaId,
    String categoriaNome,
    String categoriaCorHex,
    String descricao,
    BigDecimal valorTotal,
    Integer totalParcelas,
    LocalDate dataCompra,
    OffsetDateTime criadoEm,
    List<TransacaoResponse> parcelas
) {
}
