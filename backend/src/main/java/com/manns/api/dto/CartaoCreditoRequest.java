package com.manns.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record CartaoCreditoRequest(
    UUID contaDebitoId,

    @NotBlank(message = "O nome do cartão é obrigatório.")
    @Size(max = 60, message = "O nome do cartão deve ter no máximo 60 caracteres.")
    String nomeCartao,

    @NotBlank(message = "A bandeira do cartão é obrigatória.")
    @Size(max = 30, message = "A bandeira deve ter no máximo 30 caracteres.")
    String bandeira,

    @NotNull(message = "O limite total é obrigatório.")
    @Positive(message = "O limite total deve ser maior que zero.")
    BigDecimal limiteTotal,

    @NotNull(message = "O dia de fechamento é obrigatório.")
    @Min(value = 1, message = "O dia de fechamento deve ser entre 1 e 31.")
    @Max(value = 31, message = "O dia de fechamento deve ser entre 1 e 31.")
    Integer diaFechamento,

    @NotNull(message = "O dia de vencimento é obrigatório.")
    @Min(value = 1, message = "O dia de vencimento deve ser entre 1 e 31.")
    @Max(value = 31, message = "O dia de vencimento deve ser entre 1 e 31.")
    Integer diaVencimento,

    @Size(max = 7, message = "A cor deve estar no formato hexadecimal (#RRGGBB).")
    String corHex
) {
}
