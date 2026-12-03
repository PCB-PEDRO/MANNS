package com.manns.api.controller;

import com.manns.api.dto.LivroBibliotecaRequest;
import com.manns.api.dto.LivroBibliotecaResponse;
import com.manns.api.dto.MultaBibliotecaRequest;
import com.manns.api.dto.MultaBibliotecaResponse;
import com.manns.api.dto.PagarMultaRequest;
import com.manns.api.facade.UniversidadeFacade;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/biblioteca")
public class BibliotecaController {

    private final UniversidadeFacade universidadeFacade;

    public BibliotecaController(UniversidadeFacade universidadeFacade) {
        this.universidadeFacade = universidadeFacade;
    }

    @GetMapping("/livros")
    public ResponseEntity<List<LivroBibliotecaResponse>> listarLivros(
        @RequestParam(required = false) String status,
        Authentication auth
    ) {
        return ResponseEntity.ok(universidadeFacade.listarLivros((UUID) auth.getPrincipal(), status));
    }

    @PostMapping("/livros")
    public ResponseEntity<LivroBibliotecaResponse> criarLivro(
        @Valid @RequestBody LivroBibliotecaRequest req,
        Authentication auth
    ) {
        LivroBibliotecaResponse criado = universidadeFacade.criarLivro((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @PutMapping("/livros/{id}")
    public ResponseEntity<LivroBibliotecaResponse> atualizarLivro(
        @PathVariable UUID id,
        @Valid @RequestBody LivroBibliotecaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(universidadeFacade.atualizarLivro((UUID) auth.getPrincipal(), id, req));
    }

    @PatchMapping("/livros/{id}/devolver")
    public ResponseEntity<LivroBibliotecaResponse> devolverLivro(@PathVariable UUID id, Authentication auth) {
        return ResponseEntity.ok(universidadeFacade.devolverLivro((UUID) auth.getPrincipal(), id));
    }

    @DeleteMapping("/livros/{id}")
    public ResponseEntity<Void> excluirLivro(@PathVariable UUID id, Authentication auth) {
        universidadeFacade.excluirLivro((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/multas")
    public ResponseEntity<List<MultaBibliotecaResponse>> listarMultas(
        @RequestParam(required = false) String status,
        Authentication auth
    ) {
        return ResponseEntity.ok(universidadeFacade.listarMultas((UUID) auth.getPrincipal(), status));
    }

    @PostMapping("/multas")
    public ResponseEntity<MultaBibliotecaResponse> criarMulta(
        @Valid @RequestBody MultaBibliotecaRequest req,
        Authentication auth
    ) {
        MultaBibliotecaResponse criada = universidadeFacade.criarMulta((UUID) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PostMapping("/multas/{id}/pagar")
    public ResponseEntity<MultaBibliotecaResponse> pagarMulta(
        @PathVariable UUID id,
        @Valid @RequestBody PagarMultaRequest req,
        Authentication auth
    ) {
        return ResponseEntity.ok(universidadeFacade.pagarMulta((UUID) auth.getPrincipal(), id, req));
    }

    @DeleteMapping("/multas/{id}")
    public ResponseEntity<Void> excluirMulta(@PathVariable UUID id, Authentication auth) {
        universidadeFacade.excluirMulta((UUID) auth.getPrincipal(), id);
        return ResponseEntity.noContent().build();
    }
}
