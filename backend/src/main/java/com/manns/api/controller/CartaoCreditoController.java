package com.manns.api.controller;

import com.manns.api.dto.CartaoCreditoRequest;
import com.manns.api.dto.CartaoCreditoResponse;
import com.manns.api.facade.CartaoFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cartoes")
public class CartaoCreditoController {

    private final CartaoFacade cartaoFacade;

    public CartaoCreditoController(CartaoFacade cartaoFacade) {
        this.cartaoFacade = cartaoFacade;
    }

    @GetMapping
    public ResponseEntity<List<CartaoCreditoResponse>> listar(Authentication auth) {
        return ResponseEntity.ok(cartaoFacade.listarCartoes((UUID) auth.getPrincipal()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CartaoCreditoResponse> buscar(@PathVariable UUID id, Authentication auth) {
        return ResponseEntity.ok(cartaoFacade.buscarCartao((UUID) auth.getPrincipal(), id));
    }

    @PostMapping
    public ResponseEntity<CartaoCreditoResponse> criar(
        @Valid @RequestBody CartaoCreditoRequest req,
        Authentication auth
    ) {
        CartaoCreditoResponse criado = cartaoFacade.criarCartao((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CartaoCreditoResponse> atualizar(
        @PathVariable UUID id,
        @Valid @RequestBody CartaoCreditoRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(cartaoFacade.atualizarCartao((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, Authentication auth) {
        cartaoFacade.excluirCartao((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
