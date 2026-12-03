package com.manns.api.dto;

import java.util.UUID;

public record PagarFaturaRequest(
    UUID contaId
) {
}
