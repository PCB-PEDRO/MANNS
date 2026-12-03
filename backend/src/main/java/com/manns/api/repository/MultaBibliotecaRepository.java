package com.manns.api.repository;

import com.manns.api.model.MultaBiblioteca;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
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

    @Query("""
        SELECT m
        FROM MultaBiblioteca m
        LEFT JOIN FETCH m.livro
        LEFT JOIN FETCH m.contaPagamento
        WHERE m.usuario.id = :usuarioId
        ORDER BY m.status DESC, m.dataPagamento DESC
        """)
    List<MultaBiblioteca> findByUsuarioIdWithRelations(@Param("usuarioId") UUID usuarioId);

    @Query("""
        SELECT m
        FROM MultaBiblioteca m
        LEFT JOIN FETCH m.livro
        LEFT JOIN FETCH m.contaPagamento
        WHERE m.usuario.id = :usuarioId
          AND m.status = :status
        ORDER BY m.dataPagamento DESC
        """)
    List<MultaBiblioteca> findByUsuarioIdAndStatusWithRelations(
        @Param("usuarioId") UUID usuarioId,
        @Param("status") String status
    );

    @Query("""
        SELECT m
        FROM MultaBiblioteca m
        LEFT JOIN FETCH m.livro
        LEFT JOIN FETCH m.contaPagamento
        WHERE m.id = :id
          AND m.usuario.id = :usuarioId
        """)
    Optional<MultaBiblioteca> findByIdAndUsuarioIdWithRelations(
        @Param("id") UUID id,
        @Param("usuarioId") UUID usuarioId
    );

    List<MultaBiblioteca> findByLivroId(UUID livroId);
}
