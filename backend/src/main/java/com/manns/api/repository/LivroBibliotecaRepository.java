package com.manns.api.repository;

import com.manns.api.model.LivroBiblioteca;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LivroBibliotecaRepository extends JpaRepository<LivroBiblioteca, UUID> {

    long countByUsuarioIdAndStatus(UUID usuarioId, String status);
}
