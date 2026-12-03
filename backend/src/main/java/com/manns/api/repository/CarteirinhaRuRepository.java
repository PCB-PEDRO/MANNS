package com.manns.api.repository;

import com.manns.api.model.CarteirinhaRu;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CarteirinhaRuRepository extends JpaRepository<CarteirinhaRu, UUID> {

    Optional<CarteirinhaRu> findFirstByUsuarioIdOrderByAtualizadoEmDesc(UUID usuarioId);

    boolean existsByUsuarioId(UUID usuarioId);
}
