package com.manns.api.controller;

import com.manns.api.dto.CompraParceladaRequest;
import com.manns.api.dto.CompraParceladaResponse;
import com.manns.api.facade.CartaoFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/compras-parceladas")
public class CompraParceladaController {

    private final CartaoFacade cartaoFacade;

    public CompraParceladaController(CartaoFacade cartaoFacade) {
        this.cartaoFacade = cartaoFacade;
    }

    @GetMapping
    public ResponseEntity<List<CompraParceladaResponse>> listar(Authentication auth) {
        return ResponseEntity.ok(cartaoFacade.listarComprasParceladas((UUID) auth.getPrincipal()));
    }

    @PostMapping
    public ResponseEntity<CompraParceladaResponse> criar(
        @Valid @RequestBody CompraParceladaRequest req,
        Authentication auth
    ) {
        CompraParceladaResponse criada = cartaoFacade.criarCompraParcelada((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }
}
