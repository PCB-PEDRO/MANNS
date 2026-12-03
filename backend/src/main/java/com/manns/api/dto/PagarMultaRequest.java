package com.manns.api.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record PagarMultaRequest(
    @NotNull(message = "A conta bancária de pagamento é obrigatória.")
    UUID contaPagamentoId
) {
}
