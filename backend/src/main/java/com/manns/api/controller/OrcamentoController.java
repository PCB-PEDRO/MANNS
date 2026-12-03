package com.manns.api.controller;

import com.manns.api.dto.OrcamentoRequest;
import com.manns.api.dto.OrcamentoResponse;
import com.manns.api.facade.PlanejamentoFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orcamentos")
public class OrcamentoController {

    private final PlanejamentoFacade planejamentoFacade;

    public OrcamentoController(PlanejamentoFacade planejamentoFacade) {
        this.planejamentoFacade = planejamentoFacade;
    }

    @GetMapping
    public ResponseEntity<List<OrcamentoResponse>> listar(
        @RequestParam(required = false) Integer mes,
        @RequestParam(required = false) Integer ano,
        Authentication auth
    ) {
        return ResponseEntity.ok(planejamentoFacade.listarOrcamentos((UUID) auth.getPrincipal(), mes, ano));
    }

    @PostMapping
    public ResponseEntity<OrcamentoResponse> criar(
        @Valid @RequestBody OrcamentoRequest req,
        Authentication auth
    ) {
        OrcamentoResponse criado = planejamentoFacade.criarOrcamento((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrcamentoResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody OrcamentoRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(planejamentoFacade.atualizarOrcamento((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        planejamentoFacade.excluirOrcamento((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
