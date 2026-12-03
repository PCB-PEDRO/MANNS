package com.manns.api.repository;

import com.manns.api.model.ContaBancaria;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContaBancariaRepository extends JpaRepository<ContaBancaria, UUID> {

    List<ContaBancaria> findByUsuarioIdOrderByNomeBancoAsc(UUID usuarioId);

    Optional<ContaBancaria> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
