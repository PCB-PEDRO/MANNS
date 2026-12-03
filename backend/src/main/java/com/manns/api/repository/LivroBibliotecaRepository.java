package com.manns.api.repository;

import com.manns.api.model.LivroBiblioteca;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LivroBibliotecaRepository extends JpaRepository<LivroBiblioteca, UUID> {

    long countByUsuarioIdAndStatus(UUID usuarioId, String status);

    List<LivroBiblioteca> findByUsuarioIdOrderByDataDevolucaoAsc(UUID usuarioId);

    List<LivroBiblioteca> findByUsuarioIdAndStatusOrderByDataDevolucaoAsc(UUID usuarioId, String status);

    Optional<LivroBiblioteca> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
