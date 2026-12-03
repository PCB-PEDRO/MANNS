package com.manns.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CartaoCreditoResponse(
    UUID id,
    String nomeCartao,
    String bandeira,
    BigDecimal limiteTotal,
    BigDecimal limiteUtilizado,
    BigDecimal limiteDisponivel,
    Integer diaFechamento,
    Integer diaVencimento,
    String corHex,
    ContaResumoDto contaDebito
) {
}
