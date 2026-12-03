package com.manns.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record MultaBibliotecaResponse(
    UUID id,
    UUID livroId,
    String livroTitulo,
    UUID contaPagamentoId,
    String contaPagamentoNome,
    BigDecimal valor,
    String justificativa,
    String status,
    OffsetDateTime dataPagamento
) {
}
