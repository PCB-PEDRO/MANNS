package com.manns.api.repository;

import com.manns.api.model.TransacaoFixa;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransacaoFixaRepository extends JpaRepository<TransacaoFixa, UUID> {
}
