package com.manns.api.repository;

import com.manns.api.model.CompraParcelada;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompraParceladaRepository extends JpaRepository<CompraParcelada, UUID> {
}
