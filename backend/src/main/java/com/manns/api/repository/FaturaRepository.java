package com.manns.api.repository;

import com.manns.api.model.Fatura;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FaturaRepository extends JpaRepository<Fatura, UUID> {

    @Query("""
        SELECT f
        FROM Fatura f
        JOIN FETCH f.cartaoCredito c
        WHERE c.usuario.id = :usuarioId
          AND f.status = 'ABERTA'
          AND f.mes = :mes
          AND f.ano = :ano
        ORDER BY c.nomeCartao ASC
        """)
    List<Fatura> findFaturasAbertasByUsuarioAndCompetencia(
        @Param("usuarioId") UUID usuarioId,
        @Param("mes") Integer mes,
        @Param("ano") Integer ano
    );
}
