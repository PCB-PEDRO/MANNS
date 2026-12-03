package com.manns.api.repository;

import com.manns.api.model.Categoria;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoriaRepository extends JpaRepository<Categoria, UUID> {

    @Query("SELECT c FROM Categoria c WHERE c.usuario.id = :usuarioId OR c.usuario IS NULL ORDER BY c.nome ASC")
    List<Categoria> findAllDisponiveisByUsuarioId(@Param("usuarioId") UUID usuarioId);

    @Query("SELECT c FROM Categoria c WHERE (c.usuario.id = :usuarioId OR c.usuario IS NULL) AND c.tipo = :tipo ORDER BY c.nome ASC")
    List<Categoria> findAllDisponiveisByUsuarioIdAndTipo(
        @Param("usuarioId") UUID usuarioId,
        @Param("tipo") String tipo
    );

    @Query("SELECT c FROM Categoria c WHERE c.id = :id AND (c.usuario.id = :usuarioId OR c.usuario IS NULL)")
    Optional<Categoria> findByIdDisponivelParaUsuario(
        @Param("id") UUID id,
        @Param("usuarioId") UUID usuarioId
    );

    Optional<Categoria> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
