package com.manns.api.controller;

import com.manns.api.dto.CarteirinhaRuResponse;
import com.manns.api.dto.ConsumoRuRequest;
import com.manns.api.dto.ConsumoRuResponse;
import com.manns.api.dto.CriarCarteirinhaRuRequest;
import com.manns.api.dto.RecargaRuRequest;
import com.manns.api.dto.RecargaRuResponse;
import com.manns.api.dto.RuResumoResponse;
import com.manns.api.facade.UniversidadeFacade;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ru")
public class RuController {

    private final UniversidadeFacade universidadeFacade;

    public RuController(UniversidadeFacade universidadeFacade) {
        this.universidadeFacade = universidadeFacade;
    }

    @GetMapping
    public ResponseEntity<RuResumoResponse> resumo(Authentication auth) {
        return ResponseEntity.ok(universidadeFacade.buscarResumoRu((UUID) auth.getPrincipal()));
    }

    @PostMapping("/carteirinha")
    public ResponseEntity<CarteirinhaRuResponse> criarCarteirinha(
        @Valid @RequestBody CriarCarteirinhaRuRequest req,
        Authentication auth
    ) {
        CarteirinhaRuResponse criada = universidadeFacade.criarCarteirinhaRu((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PostMapping("/recargas")
    public ResponseEntity<RecargaRuResponse> recarregar(
        @Valid @RequestBody RecargaRuRequest req,
        Authentication auth
    ) {
        RecargaRuResponse recarga = universidadeFacade.recarregarRu((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(recarga);
    }

    @PostMapping("/consumos")
    public ResponseEntity<ConsumoRuResponse> consumir(
        @Valid @RequestBody ConsumoRuRequest req,
        Authentication auth
    ) {
        ConsumoRuResponse consumo = universidadeFacade.registrarConsumoRu((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(consumo);
    }
}
