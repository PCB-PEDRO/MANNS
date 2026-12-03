package com.manns.api.controller;

import com.manns.api.dto.AporteMetaRequest;
import com.manns.api.dto.MetaFinanceiraRequest;
import com.manns.api.dto.MetaFinanceiraResponse;
import com.manns.api.facade.PlanejamentoFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/metas")
public class MetaFinanceiraController {

    private final PlanejamentoFacade planejamentoFacade;

    public MetaFinanceiraController(PlanejamentoFacade planejamentoFacade) {
        this.planejamentoFacade = planejamentoFacade;
    }

    @GetMapping
    public ResponseEntity<List<MetaFinanceiraResponse>> listar(Authentication auth) {
        return ResponseEntity.ok(planejamentoFacade.listarMetas((UUID) auth.getPrincipal()));
    }

    @PostMapping
    public ResponseEntity<MetaFinanceiraResponse> criar(
        @Valid @RequestBody MetaFinanceiraRequest req,
        Authentication auth
    ) {
        MetaFinanceiraResponse criada = planejamentoFacade.criarMeta((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<MetaFinanceiraResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody MetaFinanceiraRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(planejamentoFacade.atualizarMeta((UUID) auth.getPrincipal(), id, req));
    }

    @PatchMapping("/{id}/aporte")
    public ResponseEntity<MetaFinanceiraResponse> aportar(
        @PathVariable UUID id,
        @Valid @RequestBody AporteMetaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(planejamentoFacade.aportarMeta((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        planejamentoFacade.excluirMeta((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
