package com.manns.api.controller;

import com.manns.api.dto.AtivoBolsaRequest;
import com.manns.api.dto.AtivoBolsaResponse;
import com.manns.api.dto.CarteiraInvestimentosResponse;
import com.manns.api.facade.PlanejamentoFacade;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/investimentos")
public class InvestimentoController {

    private final PlanejamentoFacade planejamentoFacade;

    public InvestimentoController(PlanejamentoFacade planejamentoFacade) {
        this.planejamentoFacade = planejamentoFacade;
    }

    @GetMapping
    public ResponseEntity<CarteiraInvestimentosResponse> listar(Authentication auth) {
        return ResponseEntity.ok(planejamentoFacade.listarCarteira((UUID) auth.getPrincipal()));
    }

    @PostMapping
    public ResponseEntity<AtivoBolsaResponse> criar(
        @Valid @RequestBody AtivoBolsaRequest req,
        Authentication auth
    ) {
        AtivoBolsaResponse criado = planejamentoFacade.criarAtivo((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<AtivoBolsaResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody AtivoBolsaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(planejamentoFacade.atualizarAtivo((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        planejamentoFacade.excluirAtivo((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
