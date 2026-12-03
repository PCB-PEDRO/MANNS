package com.manns.api.repository;

import com.manns.api.model.AtivoBolsa;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AtivoBolsaRepository extends JpaRepository<AtivoBolsa, UUID> {
}
