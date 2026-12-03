package com.manns.api.repository;

import com.manns.api.model.MultaBiblioteca;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MultaBibliotecaRepository extends JpaRepository<MultaBiblioteca, UUID> {

    @Query("""
        SELECT COALESCE(SUM(m.valor), 0)
        FROM MultaBiblioteca m
        WHERE m.usuario.id = :usuarioId
          AND m.status = 'PENDENTE'
        """)
    BigDecimal sumValorPendenteByUsuarioId(@Param("usuarioId") UUID usuarioId);

    boolean existsByContaPagamentoId(UUID contaPagamentoId);
}
