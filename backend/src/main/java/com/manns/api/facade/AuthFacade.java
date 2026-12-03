package com.manns.api.facade;

import com.manns.api.dto.AuthResponse;
import com.manns.api.dto.LoginRequest;
import com.manns.api.dto.RegisterRequest;
import com.manns.api.model.Usuario;
import com.manns.api.security.JwtService;
import com.manns.api.service.CategoriaService;
import com.manns.api.service.UsuarioService;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AuthFacade {

    private final UsuarioService usuarioService;
    private final CategoriaService categoriaService;
    private final JwtService jwtService;

    public AuthFacade(
        UsuarioService usuarioService,
        CategoriaService categoriaService,
        JwtService jwtService
    ) {
        this.usuarioService = usuarioService;
        this.categoriaService = categoriaService;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registrar(RegisterRequest request) {
        Usuario usuario = usuarioService.criarUsuario(request);
        categoriaService.criarCategoriasPadrao(usuario);
        String token = jwtService.generateToken(usuario);
        return new AuthResponse(token, usuarioService.toResponse(usuario));
    }

    public AuthResponse login(LoginRequest request) {
        Usuario usuario = usuarioService.autenticar(request);
        String token = jwtService.generateToken(usuario);
        return new AuthResponse(token, usuarioService.toResponse(usuario));
    }
}
