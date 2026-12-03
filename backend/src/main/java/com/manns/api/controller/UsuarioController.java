package com.manns.api.controller;

import com.manns.api.dto.UpdateUsuarioRequest;
import com.manns.api.dto.UsuarioResponse;
import com.manns.api.facade.UsuarioFacade;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioFacade usuarioFacade;

    public UsuarioController(UsuarioFacade usuarioFacade) {
        this.usuarioFacade = usuarioFacade;
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponse> me(Authentication authentication) {
        UUID usuarioId = (UUID) authentication.getPrincipal();
        return ResponseEntity.ok(usuarioFacade.buscarPerfil(usuarioId));
    }

    @PutMapping("/me")
    public ResponseEntity<UsuarioResponse> updateMe(
        Authentication authentication,
        @Valid @RequestBody UpdateUsuarioRequest request
    ) {
        UUID usuarioId = (UUID) authentication.getPrincipal();
        return ResponseEntity.ok(usuarioFacade.atualizarPerfil(usuarioId, request));
    }
}
