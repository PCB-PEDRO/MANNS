package com.manns.api.controller;

import com.manns.api.dto.TransacaoRequest;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.facade.FinanceiroFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/transacoes")
public class TransacaoController {

    private final FinanceiroFacade financeiroFacade;

    public TransacaoController(FinanceiroFacade financeiroFacade) {
        this.financeiroFacade = financeiroFacade;
    }

    @GetMapping
    public ResponseEntity<List<TransacaoResponse>> listar(
        @RequestParam(required = false) Integer mes,
        @RequestParam(required = false) Integer ano,
        @RequestParam(required = false) String tipo,
        @RequestParam(required = false) UUID contaId,
        @RequestParam(required = false) UUID cartaoCreditoId,
        @RequestParam(required = false) UUID categoriaId,
        Authentication auth
    ) {
        List<TransacaoResponse> lista = financeiroFacade.listarTransacoes(
            (UUID) auth.getPrincipal(), mes, ano, tipo, contaId, cartaoCreditoId, categoriaId
        );
        return ResponseEntity.ok(lista);
    }

    @PostMapping
    public ResponseEntity<TransacaoResponse> criar(@Valid @RequestBody TransacaoRequest req, Authentication auth) {
        TransacaoResponse criada = financeiroFacade.criarTransacao((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransacaoResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody TransacaoRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(financeiroFacade.atualizarTransacao((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        financeiroFacade.excluirTransacao((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
