package com.manns.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record LivroBibliotecaRequest(
    @NotBlank(message = "O título do livro é obrigatório.")
    @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
    String titulo,

    @NotBlank(message = "O autor do livro é obrigatório.")
    @Size(max = 100, message = "O autor deve ter no máximo 100 caracteres.")
    String autor,

    @NotBlank(message = "O código do exemplar é obrigatório.")
    @Size(max = 30, message = "O código do exemplar deve ter no máximo 30 caracteres.")
    String codigoExemplar,

    LocalDate dataEmprestimo,

    @NotNull(message = "A data de devolução é obrigatória.")
    LocalDate dataDevolucao,

    @Size(max = 15, message = "O status deve ter no máximo 15 caracteres.")
    String status
) {
}
