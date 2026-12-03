package com.manns.api.service;

import com.manns.api.dto.AporteMetaRequest;
import com.manns.api.dto.MetaFinanceiraRequest;
import com.manns.api.dto.MetaFinanceiraResponse;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.MetaFinanceira;
import com.manns.api.model.Usuario;
import com.manns.api.repository.MetaFinanceiraRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MetaFinanceiraService {

    private final MetaFinanceiraRepository metaFinanceiraRepository;
    private final UsuarioService usuarioService;
    private final ContaBancariaService contaBancariaService;

    public MetaFinanceiraService(
        MetaFinanceiraRepository metaFinanceiraRepository,
        UsuarioService usuarioService,
        ContaBancariaService contaBancariaService
    ) {
        this.metaFinanceiraRepository = metaFinanceiraRepository;
        this.usuarioService = usuarioService;
        this.contaBancariaService = contaBancariaService;
    }

    @Transactional(readOnly = true)
    public List<MetaFinanceiraResponse> listar(UUID usuarioId) {
        return metaFinanceiraRepository.findByUsuarioIdOrderByTituloAsc(usuarioId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public MetaFinanceiraResponse criar(UUID usuarioId, MetaFinanceiraRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);

        MetaFinanceira meta = new MetaFinanceira();
        meta.setUsuario(usuario);
        meta.setTitulo(request.titulo().trim());
        meta.setValorAlvo(request.valorAlvo().setScale(2, RoundingMode.HALF_UP));
        meta.setValorAtual(request.valorAtual() != null
            ? request.valorAtual().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        meta.setTaxaCdiPercentual(request.taxaCdiPercentual() != null
            ? request.taxaCdiPercentual().setScale(2, RoundingMode.HALF_UP)
            : new BigDecimal("100.00"));
        meta.setDataLimite(request.dataLimite());
        meta.setCorHex(normalizarCor(request.corHex()));

        return toResponse(metaFinanceiraRepository.save(meta));
    }

    @Transactional
    public MetaFinanceiraResponse atualizar(UUID usuarioId, UUID metaId, MetaFinanceiraRequest request) {
        MetaFinanceira meta = buscarEntidadeDoUsuario(usuarioId, metaId);
        meta.setTitulo(request.titulo().trim());
        meta.setValorAlvo(request.valorAlvo().setScale(2, RoundingMode.HALF_UP));
        if (request.valorAtual() != null) {
            meta.setValorAtual(request.valorAtual().setScale(2, RoundingMode.HALF_UP));
        }
        if (request.taxaCdiPercentual() != null) {
            meta.setTaxaCdiPercentual(request.taxaCdiPercentual().setScale(2, RoundingMode.HALF_UP));
        }
        meta.setDataLimite(request.dataLimite());
        meta.setCorHex(normalizarCor(request.corHex()));

        return toResponse(metaFinanceiraRepository.save(meta));
    }

    @Transactional
    public MetaFinanceiraResponse aportar(UUID usuarioId, UUID metaId, AporteMetaRequest request) {
        MetaFinanceira meta = buscarEntidadeDoUsuario(usuarioId, metaId);
        BigDecimal valorAporte = request.valor().setScale(2, RoundingMode.HALF_UP);

        if (request.contaId() != null) {
            contaBancariaService.debitarSaldo(usuarioId, request.contaId(), valorAporte);
        }

        meta.setValorAtual(meta.getValorAtual().add(valorAporte).setScale(2, RoundingMode.HALF_UP));
        return toResponse(metaFinanceiraRepository.save(meta));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID metaId) {
        MetaFinanceira meta = buscarEntidadeDoUsuario(usuarioId, metaId);
        metaFinanceiraRepository.delete(meta);
    }

    private MetaFinanceira buscarEntidadeDoUsuario(UUID usuarioId, UUID metaId) {
        return metaFinanceiraRepository.findByIdAndUsuarioId(metaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Meta financeira não encontrada."));
    }

    private String normalizarCor(String corHex) {
        if (corHex == null || corHex.trim().isEmpty()) {
            return "#4DE8B3";
        }
        return corHex.trim();
    }

    private MetaFinanceiraResponse toResponse(MetaFinanceira meta) {
        BigDecimal alvo = meta.getValorAlvo().setScale(2, RoundingMode.HALF_UP);
        BigDecimal atual = meta.getValorAtual().setScale(2, RoundingMode.HALF_UP);
        BigDecimal faltante = alvo.subtract(atual).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal percentual = alvo.compareTo(BigDecimal.ZERO) > 0
            ? atual.multiply(BigDecimal.valueOf(100)).divide(alvo, 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return new MetaFinanceiraResponse(
            meta.getId(),
            meta.getTitulo(),
            alvo,
            atual,
            meta.getTaxaCdiPercentual(),
            meta.getDataLimite(),
            meta.getCorHex(),
            percentual,
            faltante
        );
    }
}
