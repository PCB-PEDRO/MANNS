package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record AtivoBolsaRequest(
    @NotBlank(message = "O ticker é obrigatório.")
    @Size(max = 12, message = "O ticker deve ter no máximo 12 caracteres.")
    String ticker,

    @NotBlank(message = "O nome do ativo é obrigatório.")
    @Size(max = 100, message = "O nome do ativo deve ter no máximo 100 caracteres.")
    String nomeAtivo,

    @NotBlank(message = "O tipo do ativo é obrigatório.")
    @Size(max = 10, message = "O tipo deve ter no máximo 10 caracteres.")
    String tipo,

    @NotNull(message = "A quantidade de cotas é obrigatória.")
    @PositiveOrZero(message = "A quantidade de cotas não pode ser negativa.")
    Integer quantidadeCotas,

    @NotNull(message = "O preço médio por cota é obrigatório.")
    @PositiveOrZero(message = "O preço médio não pode ser negativo.")
    BigDecimal precoMedioCota,

    @NotNull(message = "A cotação atual é obrigatória.")
    @PositiveOrZero(message = "A cotação atual não pode ser negativa.")
    BigDecimal cotacaoAtual,

    @PositiveOrZero(message = "O provento mensal por cota não pode ser negativo.")
    BigDecimal proventoMensalCota
) {
}
