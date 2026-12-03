package com.manns.api.repository;

import com.manns.api.model.ConsumoRu;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConsumoRuRepository extends JpaRepository<ConsumoRu, UUID> {

    List<ConsumoRu> findTop20ByCarteirinhaIdOrderByDataConsumoDesc(UUID carteirinhaId);

    List<ConsumoRu> findByCarteirinhaIdOrderByDataConsumoDesc(UUID carteirinhaId);
}
