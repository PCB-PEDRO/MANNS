package com.manns.api.repository;

import com.manns.api.model.CartaoCredito;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CartaoCreditoRepository extends JpaRepository<CartaoCredito, UUID> {

    @Query("""
        SELECT c
        FROM CartaoCredito c
        LEFT JOIN FETCH c.contaDebito
        WHERE c.usuario.id = :usuarioId
        ORDER BY c.nomeCartao ASC
        """)
    List<CartaoCredito> findByUsuarioIdWithContaDebito(@Param("usuarioId") UUID usuarioId);

    @Query("""
        SELECT c
        FROM CartaoCredito c
        LEFT JOIN FETCH c.contaDebito
        WHERE c.id = :id
          AND c.usuario.id = :usuarioId
        """)
    Optional<CartaoCredito> findByIdAndUsuarioIdWithContaDebito(
        @Param("id") UUID id,
        @Param("usuarioId") UUID usuarioId
    );

    Optional<CartaoCredito> findByIdAndUsuarioId(UUID id, UUID usuarioId);

    List<CartaoCredito> findByContaDebitoId(UUID contaDebitoId);
}
