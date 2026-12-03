package com.manns.api.service;

import com.manns.api.dto.TransacaoFixaRequest;
import com.manns.api.dto.TransacaoFixaResponse;
import com.manns.api.dto.TransacaoFixaStatusRequest;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.Categoria;
import com.manns.api.model.TransacaoFixa;
import com.manns.api.model.Usuario;
import com.manns.api.repository.TransacaoFixaRepository;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TransacaoFixaService {

    private final TransacaoFixaRepository transacaoFixaRepository;
    private final UsuarioService usuarioService;
    private final CategoriaService categoriaService;

    public TransacaoFixaService(
        TransacaoFixaRepository transacaoFixaRepository,
        UsuarioService usuarioService,
        CategoriaService categoriaService
    ) {
        this.transacaoFixaRepository = transacaoFixaRepository;
        this.usuarioService = usuarioService;
        this.categoriaService = categoriaService;
    }

    @Transactional(readOnly = true)
    public List<TransacaoFixaResponse> listar(UUID usuarioId) {
        return transacaoFixaRepository.findByUsuarioIdWithCategoria(usuarioId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public TransacaoFixaResponse criar(UUID usuarioId, TransacaoFixaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);
        String tipoNormalizado = categoriaService.validarTipo(request.tipo());

        TransacaoFixa fixa = new TransacaoFixa();
        fixa.setUsuario(usuario);
        fixa.setCategoria(categoria);
        fixa.setTipo(tipoNormalizado);
        fixa.setDescricao(request.descricao().trim());
        fixa.setValorMensal(request.valorMensal().setScale(2, RoundingMode.HALF_UP));
        fixa.setDiaVencimento(request.diaVencimento());
        fixa.setAtiva(request.ativa() != null ? request.ativa() : Boolean.TRUE);

        return toResponse(transacaoFixaRepository.save(fixa));
    }

    @Transactional
    public TransacaoFixaResponse atualizar(UUID usuarioId, UUID fixaId, TransacaoFixaRequest request) {
        TransacaoFixa fixa = buscarEntidadeDoUsuario(usuarioId, fixaId);
        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);
        String tipoNormalizado = categoriaService.validarTipo(request.tipo());

        fixa.setCategoria(categoria);
        fixa.setTipo(tipoNormalizado);
        fixa.setDescricao(request.descricao().trim());
        fixa.setValorMensal(request.valorMensal().setScale(2, RoundingMode.HALF_UP));
        fixa.setDiaVencimento(request.diaVencimento());
        if (request.ativa() != null) {
            fixa.setAtiva(request.ativa());
        }

        return toResponse(transacaoFixaRepository.save(fixa));
    }

    @Transactional
    public TransacaoFixaResponse alterarStatus(UUID usuarioId, UUID fixaId, TransacaoFixaStatusRequest request) {
        TransacaoFixa fixa = buscarEntidadeDoUsuario(usuarioId, fixaId);
        boolean novoStatus = (request != null && request.ativa() != null)
            ? request.ativa()
            : !Boolean.TRUE.equals(fixa.getAtiva());
        fixa.setAtiva(novoStatus);
        return toResponse(transacaoFixaRepository.save(fixa));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID fixaId) {
        TransacaoFixa fixa = buscarEntidadeDoUsuario(usuarioId, fixaId);
        transacaoFixaRepository.delete(fixa);
    }

    private TransacaoFixa buscarEntidadeDoUsuario(UUID usuarioId, UUID fixaId) {
        return transacaoFixaRepository.findByIdAndUsuarioId(fixaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Transação fixa não encontrada."));
    }

    private TransacaoFixaResponse toResponse(TransacaoFixa fixa) {
        return new TransacaoFixaResponse(
            fixa.getId(),
            fixa.getCategoria().getId(),
            fixa.getCategoria().getNome(),
            fixa.getCategoria().getCorHex(),
            fixa.getTipo(),
            fixa.getDescricao(),
            fixa.getValorMensal(),
            fixa.getDiaVencimento(),
            fixa.getAtiva(),
            fixa.getCriadoEm()
        );
    }
}
