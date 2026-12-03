package com.manns.api.repository;

import com.manns.api.model.Orcamento;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrcamentoRepository extends JpaRepository<Orcamento, UUID> {
}
