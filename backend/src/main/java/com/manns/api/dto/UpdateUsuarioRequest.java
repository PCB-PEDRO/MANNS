package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateUsuarioRequest(
    @NotBlank(message = "O nome é obrigatório.")
    @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres.")
    String nome,

    @Size(max = 100, message = "A universidade deve ter no máximo 100 caracteres.")
    String universidade,

    @Size(max = 100, message = "O curso deve ter no máximo 100 caracteres.")
    String curso,

    @Size(max = 30, message = "O semestre deve ter no máximo 30 caracteres.")
    String semestre,

    @Size(max = 30, message = "A matrícula/RA deve ter no máximo 30 caracteres.")
    String matriculaRa,

    @NotBlank(message = "O tema é obrigatório.")
    @Size(max = 10, message = "O tema deve ter no máximo 10 caracteres.")
    String tema
) {
}
