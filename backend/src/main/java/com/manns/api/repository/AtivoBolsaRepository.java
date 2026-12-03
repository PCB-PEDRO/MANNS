package com.manns.api.repository;

import com.manns.api.model.AtivoBolsa;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AtivoBolsaRepository extends JpaRepository<AtivoBolsa, UUID> {

    List<AtivoBolsa> findByUsuarioIdOrderByTickerAsc(UUID usuarioId);

    Optional<AtivoBolsa> findByIdAndUsuarioId(UUID id, UUID usuarioId);

    boolean existsByUsuarioIdAndTicker(UUID usuarioId, String ticker);

    boolean existsByUsuarioIdAndTickerAndIdNot(UUID usuarioId, String ticker, UUID id);
}
