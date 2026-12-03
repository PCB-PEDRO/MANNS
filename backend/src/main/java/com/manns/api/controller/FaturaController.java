package com.manns.api.controller;

import com.manns.api.dto.FaturaDetalheResponse;
import com.manns.api.dto.FaturaResumoDto;
import com.manns.api.dto.PagarFaturaRequest;
import com.manns.api.facade.CartaoFacade;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/faturas")
public class FaturaController {

    private final CartaoFacade cartaoFacade;

    public FaturaController(CartaoFacade cartaoFacade) {
        this.cartaoFacade = cartaoFacade;
    }

    @GetMapping
    public ResponseEntity<List<FaturaResumoDto>> listar(
        @RequestParam(required = false) UUID cartaoCreditoId,
        @RequestParam(required = false) Integer mes,
        @RequestParam(required = false) Integer ano,
        @RequestParam(required = false) String status,
        Authentication auth
    ) {
        List<FaturaResumoDto> faturas = cartaoFacade.listarFaturas(
            (UUID) auth.getPrincipal(), cartaoCreditoId, mes, ano, status
        );
        return ResponseEntity.ok(faturas);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FaturaDetalheResponse> buscarDetalhes(@PathVariable UUID id, Authentication auth) {
        return ResponseEntity.ok(cartaoFacade.buscarDetalhesFatura((UUID) auth.getPrincipal(), id));
    }

    @PostMapping("/{id}/pagar")
    public ResponseEntity<FaturaDetalheResponse> pagar(
        @PathVariable UUID id,
        @RequestBody(required = false) PagarFaturaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(cartaoFacade.pagarFatura((UUID) auth.getPrincipal(), id, req));
    }
}
