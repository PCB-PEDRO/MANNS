package com.manns.api.repository;

import com.manns.api.model.TransacaoFixa;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TransacaoFixaRepository extends JpaRepository<TransacaoFixa, UUID> {

    @Query("""
        SELECT tf
        FROM TransacaoFixa tf
        JOIN FETCH tf.categoria
        WHERE tf.usuario.id = :usuarioId
        ORDER BY tf.diaVencimento ASC, tf.descricao ASC
        """)
    List<TransacaoFixa> findByUsuarioIdWithCategoria(@Param("usuarioId") UUID usuarioId);

    Optional<TransacaoFixa> findByIdAndUsuarioId(UUID id, UUID usuarioId);

    boolean existsByCategoriaId(UUID categoriaId);
}
