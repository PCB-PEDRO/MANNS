package com.manns.api.repository;

import com.manns.api.model.RecargaRu;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RecargaRuRepository extends JpaRepository<RecargaRu, UUID> {

    boolean existsByContaOrigemId(UUID contaOrigemId);

    @Query("""
        SELECT r
        FROM RecargaRu r
        JOIN FETCH r.contaOrigem
        WHERE r.carteirinha.id = :carteirinhaId
        ORDER BY r.dataRecarga DESC
        """)
    List<RecargaRu> findRecentesByCarteirinhaId(
        @Param("carteirinhaId") UUID carteirinhaId,
        Pageable pageable
    );

    @Query("""
        SELECT r
        FROM RecargaRu r
        JOIN FETCH r.contaOrigem
        WHERE r.carteirinha.id = :carteirinhaId
        ORDER BY r.dataRecarga DESC
        """)
    List<RecargaRu> findAllByCarteirinhaIdOrderByDataRecargaDesc(
        @Param("carteirinhaId") UUID carteirinhaId
    );
}
