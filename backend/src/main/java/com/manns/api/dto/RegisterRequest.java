package com.manns.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "O nome é obrigatório.")
    @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres.")
    String nome,

    @NotBlank(message = "O e-mail é obrigatório.")
    @Email(message = "Formato de e-mail inválido.")
    @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres.")
    String email,

    @NotBlank(message = "A senha é obrigatória.")
    @Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres.")
    String senha,

    @Size(max = 100, message = "A universidade deve ter no máximo 100 caracteres.")
    String universidade,

    @Size(max = 100, message = "O curso deve ter no máximo 100 caracteres.")
    String curso,

    @Size(max = 30, message = "O semestre deve ter no máximo 30 caracteres.")
    String semestre,

    @Size(max = 30, message = "A matrícula/RA deve ter no máximo 30 caracteres.")
    String matriculaRa
) {
}
