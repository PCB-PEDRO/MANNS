package com.manns.api.repository;

import com.manns.api.model.CartaoCredito;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CartaoCreditoRepository extends JpaRepository<CartaoCredito, UUID> {
}
