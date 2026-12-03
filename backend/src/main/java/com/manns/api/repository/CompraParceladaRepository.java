package com.manns.api.repository;

import com.manns.api.model.CompraParcelada;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CompraParceladaRepository extends JpaRepository<CompraParcelada, UUID> {

    @Query("""
        SELECT cp
        FROM CompraParcelada cp
        JOIN FETCH cp.cartaoCredito
        JOIN FETCH cp.categoria
        WHERE cp.usuario.id = :usuarioId
        ORDER BY cp.dataCompra DESC, cp.criadoEm DESC
        """)
    List<CompraParcelada> findByUsuarioIdWithRelations(@Param("usuarioId") UUID usuarioId);

    boolean existsByCategoriaId(UUID categoriaId);

    boolean existsByCartaoCreditoId(UUID cartaoCreditoId);

    void deleteByCartaoCreditoId(UUID cartaoCreditoId);
}
