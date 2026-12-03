package com.manns.api.repository;

import com.manns.api.model.MetaFinanceira;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MetaFinanceiraRepository extends JpaRepository<MetaFinanceira, UUID> {
}
