package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record TransacaoRequest(
    UUID contaId,
    UUID cartaoCreditoId,

    @NotNull(message = "A categoria é obrigatória.")
    UUID categoriaId,

    @NotBlank(message = "O tipo da transação é obrigatório.")
    @Size(max = 10, message = "O tipo deve ter no máximo 10 caracteres.")
    String tipo,

    @NotNull(message = "O valor é obrigatório.")
    @Positive(message = "O valor deve ser maior que zero.")
    BigDecimal valor,

    @NotBlank(message = "A descrição é obrigatória.")
    @Size(max = 150, message = "A descrição deve ter no máximo 150 caracteres.")
    String descricao,

    LocalDate dataTransacao,

    @Size(max = 15, message = "O status deve ter no máximo 15 caracteres.")
    String status
) {
}
