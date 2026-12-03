package com.manns.api.facade;

import com.manns.api.dto.UpdateUsuarioRequest;
import com.manns.api.dto.UsuarioResponse;
import com.manns.api.service.UsuarioService;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class UsuarioFacade {

    private final UsuarioService usuarioService;

    public UsuarioFacade(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    public UsuarioResponse buscarPerfil(UUID usuarioId) {
        return usuarioService.buscarPerfil(usuarioId);
    }

    @Transactional
    public UsuarioResponse atualizarPerfil(UUID usuarioId, UpdateUsuarioRequest request) {
        return usuarioService.atualizarPerfil(usuarioId, request);
    }
}
