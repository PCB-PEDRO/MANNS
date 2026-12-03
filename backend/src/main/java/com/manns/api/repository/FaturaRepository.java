package com.manns.api.repository;

import com.manns.api.model.Fatura;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FaturaRepository extends JpaRepository<Fatura, UUID> {
}
