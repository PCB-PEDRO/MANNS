package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ContaRequest(
    @NotBlank(message = "O nome do banco é obrigatório.")
    @Size(max = 50, message = "O nome do banco deve ter no máximo 50 caracteres.")
    String nomeBanco,

    BigDecimal saldoDisponivel,

    @NotBlank(message = "O tipo da conta é obrigatório.")
    @Size(max = 20, message = "O tipo da conta deve ter no máximo 20 caracteres.")
    String tipo,

    @Size(max = 7, message = "A cor deve estar no formato hexadecimal (#RRGGBB).")
    String corHex
) {
}
