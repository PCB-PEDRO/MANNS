package com.manns.api.controller;

import com.manns.api.dto.TransacaoFixaRequest;
import com.manns.api.dto.TransacaoFixaResponse;
import com.manns.api.dto.TransacaoFixaStatusRequest;
import com.manns.api.facade.FinanceiroFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/transacoes-fixas")
public class TransacaoFixaController {

    private final FinanceiroFacade financeiroFacade;

    public TransacaoFixaController(FinanceiroFacade financeiroFacade) {
        this.financeiroFacade = financeiroFacade;
    }

    @GetMapping
    public ResponseEntity<List<TransacaoFixaResponse>> listar(Authentication auth) {
        return ResponseEntity.ok(financeiroFacade.listarTransacoesFixas((UUID) auth.getPrincipal()));
    }

    @PostMapping
    public ResponseEntity<TransacaoFixaResponse> criar(
        @Valid @RequestBody TransacaoFixaRequest req,
        Authentication auth
    ) {
        TransacaoFixaResponse criada = financeiroFacade.criarTransacaoFixa((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransacaoFixaResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody TransacaoFixaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(financeiroFacade.atualizarTransacaoFixa((UUID) auth.getPrincipal(), id, req));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TransacaoFixaResponse> alterarStatus(
        @PathVariable UUID id,
        @RequestBody(required = false) TransacaoFixaStatusRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(
            financeiroFacade.alterarStatusTransacaoFixa((UUID) auth.getPrincipal(), id, req)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        financeiroFacade.excluirTransacaoFixa((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
