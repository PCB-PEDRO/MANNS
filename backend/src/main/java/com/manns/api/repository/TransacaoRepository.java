package com.manns.api.repository;

import com.manns.api.model.Transacao;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TransacaoRepository extends JpaRepository<Transacao, UUID>, JpaSpecificationExecutor<Transacao> {

    @Query("""
        SELECT COALESCE(SUM(t.valor), 0)
        FROM Transacao t
        WHERE t.usuario.id = :usuarioId
          AND t.tipo = :tipo
          AND t.dataTransacao >= :inicio
          AND t.dataTransacao <= :fim
        """)
    BigDecimal sumValorByUsuarioIdAndTipoAndPeriodo(
        @Param("usuarioId") UUID usuarioId,
        @Param("tipo") String tipo,
        @Param("inicio") LocalDate inicio,
        @Param("fim") LocalDate fim
    );

    @Query("""
        SELECT t.categoria.id, COALESCE(SUM(t.valor), 0)
        FROM Transacao t
        WHERE t.usuario.id = :usuarioId
          AND t.tipo = 'DESPESA'
          AND t.dataTransacao >= :inicio
          AND t.dataTransacao <= :fim
        GROUP BY t.categoria.id
        """)
    List<Object[]> sumDespesasPorCategoriaNoPeriodo(
        @Param("usuarioId") UUID usuarioId,
        @Param("inicio") LocalDate inicio,
        @Param("fim") LocalDate fim
    );

    @Query("""
        SELECT t
        FROM Transacao t
        JOIN FETCH t.categoria
        WHERE t.usuario.id = :usuarioId
        ORDER BY t.dataTransacao DESC, t.criadoEm DESC
        """)
    List<Transacao> findUltimasTransacoesByUsuarioId(
        @Param("usuarioId") UUID usuarioId,
        Pageable pageable
    );

    Optional<Transacao> findByIdAndUsuarioId(UUID id, UUID usuarioId);

    boolean existsByContaId(UUID contaId);

    boolean existsByCategoriaId(UUID categoriaId);

    boolean existsByCartaoCreditoId(UUID cartaoCreditoId);

    @Query("""
        SELECT t
        FROM Transacao t
        JOIN FETCH t.categoria
        LEFT JOIN FETCH t.conta
        LEFT JOIN FETCH t.cartaoCredito
        LEFT JOIN FETCH t.fatura
        WHERE t.fatura.id = :faturaId
        ORDER BY t.dataTransacao ASC, t.criadoEm ASC
        """)
    List<Transacao> findByFaturaIdWithRelations(@Param("faturaId") UUID faturaId);

    @Query("""
        SELECT t
        FROM Transacao t
        JOIN FETCH t.categoria
        LEFT JOIN FETCH t.conta
        LEFT JOIN FETCH t.cartaoCredito
        LEFT JOIN FETCH t.fatura
        WHERE t.compraParcelada.id = :compraParceladaId
        ORDER BY t.numeroParcela ASC
        """)
    List<Transacao> findByCompraParceladaIdOrderByNumeroParcelaAsc(@Param("compraParceladaId") UUID compraParceladaId);

    void deleteByContaId(UUID contaId);

    void deleteByCartaoCreditoId(UUID cartaoCreditoId);
}
