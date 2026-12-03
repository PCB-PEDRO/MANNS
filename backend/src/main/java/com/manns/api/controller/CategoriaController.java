package com.manns.api.controller;

import com.manns.api.dto.CategoriaRequest;
import com.manns.api.dto.CategoriaResponse;
import com.manns.api.facade.FinanceiroFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/categorias")
public class CategoriaController {

    private final FinanceiroFacade financeiroFacade;

    public CategoriaController(FinanceiroFacade financeiroFacade) {
        this.financeiroFacade = financeiroFacade;
    }

    @GetMapping
    public ResponseEntity<List<CategoriaResponse>> listar(
        @RequestParam(required = false) String tipo,
        Authentication auth
    ) {
        return ResponseEntity.ok(financeiroFacade.listarCategorias((UUID) auth.getPrincipal(), tipo));
    }

    @PostMapping
    public ResponseEntity<CategoriaResponse> criar(@Valid @RequestBody CategoriaRequest req, Authentication auth) {
        CategoriaResponse criada = financeiroFacade.criarCategoria((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoriaResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody CategoriaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(financeiroFacade.atualizarCategoria((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        financeiroFacade.excluirCategoria((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
