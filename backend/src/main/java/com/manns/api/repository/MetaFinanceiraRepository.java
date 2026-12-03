package com.manns.api.repository;

import com.manns.api.model.MetaFinanceira;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MetaFinanceiraRepository extends JpaRepository<MetaFinanceira, UUID> {

    List<MetaFinanceira> findByUsuarioIdOrderByTituloAsc(UUID usuarioId);

    Optional<MetaFinanceira> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
