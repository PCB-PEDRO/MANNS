package com.manns.api.dto;

import java.util.List;

public record RuResumoResponse(
    CarteirinhaRuResponse carteirinha,
    List<ConsumoRuResponse> consumos,
    List<RecargaRuResponse> recargas
) {
}
