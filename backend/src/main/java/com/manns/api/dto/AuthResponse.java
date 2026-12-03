package com.manns.api.dto;

public record AuthResponse(
    String token,
    UsuarioResponse usuario
) {
}
