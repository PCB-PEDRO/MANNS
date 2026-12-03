package com.manns.api.repository;

import com.manns.api.model.RecargaRu;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecargaRuRepository extends JpaRepository<RecargaRu, UUID> {

    boolean existsByContaOrigemId(UUID contaOrigemId);
}
