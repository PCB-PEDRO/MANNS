package com.manns.api.repository;

import com.manns.api.model.Transacao;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransacaoRepository extends JpaRepository<Transacao, UUID> {
}
