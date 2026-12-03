package com.manns.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record TransacaoFixaRequest(
    @NotNull(message = "A categoria é obrigatória.")
    UUID categoriaId,

    @NotBlank(message = "O tipo é obrigatório.")
    @Size(max = 10, message = "O tipo deve ter no máximo 10 caracteres.")
    String tipo,

    @NotBlank(message = "A descrição é obrigatória.")
    @Size(max = 150, message = "A descrição deve ter no máximo 150 caracteres.")
    String descricao,

    @NotNull(message = "O valor mensal é obrigatório.")
    @Positive(message = "O valor mensal deve ser maior que zero.")
    BigDecimal valorMensal,

    @NotNull(message = "O dia de vencimento é obrigatório.")
    @Min(value = 1, message = "O dia de vencimento deve ser entre 1 e 31.")
    @Max(value = 31, message = "O dia de vencimento deve ser entre 1 e 31.")
    Integer diaVencimento,

    Boolean ativa
) {
}
