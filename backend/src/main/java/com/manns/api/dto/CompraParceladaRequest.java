package com.manns.api.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CompraParceladaRequest(
    @NotNull(message = "O cartão de crédito é obrigatório.")
    UUID cartaoCreditoId,

    @NotNull(message = "A categoria é obrigatória.")
    UUID categoriaId,

    @NotBlank(message = "A descrição da compra é obrigatória.")
    @Size(max = 150, message = "A descrição deve ter no máximo 150 caracteres.")
    String descricao,

    @NotNull(message = "O valor total é obrigatório.")
    @Positive(message = "O valor total deve ser maior que zero.")
    BigDecimal valorTotal,

    @NotNull(message = "O número de parcelas é obrigatório.")
    @Min(value = 2, message = "Uma compra parcelada deve ter pelo menos 2 parcelas.")
    Integer totalParcelas,

    LocalDate dataCompra
) {
}
