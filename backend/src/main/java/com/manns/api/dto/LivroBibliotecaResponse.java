package com.manns.api.dto;

import java.time.LocalDate;
import java.util.UUID;

public record LivroBibliotecaResponse(
    UUID id,
    String titulo,
    String autor,
    String codigoExemplar,
    LocalDate dataEmprestimo,
    LocalDate dataDevolucao,
    String status
) {
}
