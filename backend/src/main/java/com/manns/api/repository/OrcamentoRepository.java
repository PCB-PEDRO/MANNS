package com.manns.api.repository;

import com.manns.api.model.Orcamento;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrcamentoRepository extends JpaRepository<Orcamento, UUID> {

    @Query("""
        SELECT o
        FROM Orcamento o
        JOIN FETCH o.categoria
        WHERE o.usuario.id = :usuarioId
          AND o.mes = :mes
          AND o.ano = :ano
        ORDER BY o.categoria.nome ASC
        """)
    List<Orcamento> findByUsuarioIdAndMesAndAnoWithCategoria(
        @Param("usuarioId") UUID usuarioId,
        @Param("mes") Integer mes,
        @Param("ano") Integer ano
    );

    boolean existsByCategoriaId(UUID categoriaId);

    Optional<Orcamento> findByIdAndUsuarioId(UUID id, UUID usuarioId);

    boolean existsByUsuarioIdAndCategoriaIdAndMesAndAno(
        UUID usuarioId,
        UUID categoriaId,
        Integer mes,
        Integer ano
    );

    boolean existsByUsuarioIdAndCategoriaIdAndMesAndAnoAndIdNot(
        UUID usuarioId,
        UUID categoriaId,
        Integer mes,
        Integer ano,
        UUID id
    );
}
