package com.manns.api.service;

import com.manns.api.dto.LoginRequest;
import com.manns.api.dto.RegisterRequest;
import com.manns.api.dto.UpdateUsuarioRequest;
import com.manns.api.dto.UsuarioResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.exception.UnauthorizedException;
import com.manns.api.model.Usuario;
import com.manns.api.repository.UsuarioRepository;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Usuario criarUsuario(RegisterRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmail(emailNormalizado)) {
            throw new BusinessRuleException("Já existe uma conta cadastrada com este e-mail.");
        }

        Usuario usuario = new Usuario();
        usuario.setNome(request.nome().trim());
        usuario.setEmail(emailNormalizado);
        usuario.setSenhaHash(passwordEncoder.encode(request.senha()));
        usuario.setUniversidade(normalizeOptional(request.universidade()));
        usuario.setCurso(normalizeOptional(request.curso()));
        usuario.setSemestre(normalizeOptional(request.semestre()));
        usuario.setMatriculaRa(normalizeOptional(request.matriculaRa()));
        usuario.setTema("DARK");

        return usuarioRepository.save(usuario);
    }

    public Usuario autenticar(LoginRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(emailNormalizado)
            .orElseThrow(() -> new UnauthorizedException("E-mail ou senha inválidos."));

        if (!passwordEncoder.matches(request.senha(), usuario.getSenhaHash())) {
            throw new UnauthorizedException("E-mail ou senha inválidos.");
        }

        return usuario;
    }

    public Usuario buscarPorId(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
    }

    public UsuarioResponse buscarPerfil(UUID usuarioId) {
        return toResponse(buscarPorId(usuarioId));
    }

    public UsuarioResponse atualizarPerfil(UUID usuarioId, UpdateUsuarioRequest request) {
        Usuario usuario = buscarPorId(usuarioId);
        String temaNormalizado = request.tema().trim().toUpperCase();
        if (!"DARK".equals(temaNormalizado) && !"LIGHT".equals(temaNormalizado)) {
            throw new BusinessRuleException("Tema inválido. Valores permitidos: DARK ou LIGHT.");
        }

        usuario.setNome(request.nome().trim());
        usuario.setUniversidade(normalizeOptional(request.universidade()));
        usuario.setCurso(normalizeOptional(request.curso()));
        usuario.setSemestre(normalizeOptional(request.semestre()));
        usuario.setMatriculaRa(normalizeOptional(request.matriculaRa()));
        usuario.setTema(temaNormalizado);

        Usuario salvo = usuarioRepository.save(usuario);
        return toResponse(salvo);
    }

    public UsuarioResponse toResponse(Usuario usuario) {
        return new UsuarioResponse(
            usuario.getId(),
            usuario.getNome(),
            usuario.getEmail(),
            usuario.getUniversidade(),
            usuario.getCurso(),
            usuario.getSemestre(),
            usuario.getMatriculaRa(),
            usuario.getTema(),
            usuario.getCriadoEm()
        );
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
