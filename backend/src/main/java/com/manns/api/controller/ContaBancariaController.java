package com.manns.api.controller;

import com.manns.api.dto.ContaRequest;
import com.manns.api.dto.ContaResponse;
import com.manns.api.facade.FinanceiroFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/contas")
public class ContaBancariaController {

    private final FinanceiroFacade financeiroFacade;

    public ContaBancariaController(FinanceiroFacade financeiroFacade) {
        this.financeiroFacade = financeiroFacade;
    }

    @GetMapping
    public ResponseEntity<List<ContaResponse>> listar(Authentication auth) {
        return ResponseEntity.ok(financeiroFacade.listarContas((UUID) auth.getPrincipal()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContaResponse> buscar(@PathVariable UUID id, Authentication auth) {
        return ResponseEntity.ok(financeiroFacade.buscarConta((UUID) auth.getPrincipal(), id));
    }

    @PostMapping
    public ResponseEntity<ContaResponse> criar(@Valid @RequestBody ContaRequest req, Authentication auth) {
        ContaResponse criada = financeiroFacade.criarConta((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ContaResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody ContaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(financeiroFacade.atualizarConta((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        financeiroFacade.excluirConta((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
