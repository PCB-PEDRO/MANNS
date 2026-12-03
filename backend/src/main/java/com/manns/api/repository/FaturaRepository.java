package com.manns.api.repository;

import com.manns.api.model.Fatura;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FaturaRepository extends JpaRepository<Fatura, UUID>, JpaSpecificationExecutor<Fatura> {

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

    Optional<Fatura> findByCartaoCreditoIdAndMesAndAno(UUID cartaoCreditoId, Integer mes, Integer ano);

    @Query("""
        SELECT f
        FROM Fatura f
        JOIN FETCH f.cartaoCredito c
        LEFT JOIN FETCH c.contaDebito
        WHERE f.id = :id
          AND c.usuario.id = :usuarioId
        """)
    Optional<Fatura> findByIdAndUsuarioIdWithCartao(
        @Param("id") UUID id,
        @Param("usuarioId") UUID usuarioId
    );

    @Query("""
        SELECT COALESCE(SUM(f.valorTotal), 0)
        FROM Fatura f
        WHERE f.cartaoCredito.id = :cartaoId
          AND f.status IN ('ABERTA', 'FECHADA')
        """)
    BigDecimal sumValorUtilizadoByCartaoId(@Param("cartaoId") UUID cartaoId);

    boolean existsByCartaoCreditoId(UUID cartaoCreditoId);

    void deleteByCartaoCreditoId(UUID cartaoCreditoId);
}
