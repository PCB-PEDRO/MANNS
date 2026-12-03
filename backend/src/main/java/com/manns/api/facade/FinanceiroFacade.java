package com.manns.api.facade;

import com.manns.api.dto.CategoriaRequest;
import com.manns.api.dto.CategoriaResponse;
import com.manns.api.dto.ContaRequest;
import com.manns.api.dto.ContaResponse;
import com.manns.api.dto.TransacaoFixaRequest;
import com.manns.api.dto.TransacaoFixaResponse;
import com.manns.api.dto.TransacaoFixaStatusRequest;
import com.manns.api.dto.TransacaoRequest;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.service.CategoriaService;
import com.manns.api.service.ContaBancariaService;
import com.manns.api.service.TransacaoFixaService;
import com.manns.api.service.TransacaoService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class FinanceiroFacade {

    private final ContaBancariaService contaBancariaService;
    private final CategoriaService categoriaService;
    private final TransacaoService transacaoService;
    private final TransacaoFixaService transacaoFixaService;

    public FinanceiroFacade(
        ContaBancariaService contaBancariaService,
        CategoriaService categoriaService,
        TransacaoService transacaoService,
        TransacaoFixaService transacaoFixaService
    ) {
        this.contaBancariaService = contaBancariaService;
        this.categoriaService = categoriaService;
        this.transacaoService = transacaoService;
        this.transacaoFixaService = transacaoFixaService;
    }

    public List<ContaResponse> listarContas(UUID usuarioId) {
        return contaBancariaService.listar(usuarioId);
    }

    public ContaResponse buscarConta(UUID usuarioId, UUID contaId) {
        return contaBancariaService.buscarPorId(usuarioId, contaId);
    }

    @Transactional
    public ContaResponse criarConta(UUID usuarioId, ContaRequest request) {
        return contaBancariaService.criar(usuarioId, request);
    }

    @Transactional
    public ContaResponse atualizarConta(UUID usuarioId, UUID contaId, ContaRequest request) {
        return contaBancariaService.atualizar(usuarioId, contaId, request);
    }

    @Transactional
    public void excluirConta(UUID usuarioId, UUID contaId) {
        contaBancariaService.excluir(usuarioId, contaId);
    }

    public List<CategoriaResponse> listarCategorias(UUID usuarioId, String tipo) {
        return categoriaService.listar(usuarioId, tipo);
    }

    @Transactional
    public CategoriaResponse criarCategoria(UUID usuarioId, CategoriaRequest request) {
        return categoriaService.criar(usuarioId, request);
    }

    @Transactional
    public CategoriaResponse atualizarCategoria(UUID usuarioId, UUID categoriaId, CategoriaRequest request) {
        return categoriaService.atualizar(usuarioId, categoriaId, request);
    }

    @Transactional
    public void excluirCategoria(UUID usuarioId, UUID categoriaId) {
        categoriaService.excluir(usuarioId, categoriaId);
    }

    public List<TransacaoResponse> listarTransacoes(
        UUID usuarioId,
        Integer mes,
        Integer ano,
        String tipo,
        UUID contaId,
        UUID cartaoCreditoId,
        UUID categoriaId
    ) {
        return transacaoService.listar(usuarioId, mes, ano, tipo, contaId, cartaoCreditoId, categoriaId);
    }

    @Transactional
    public TransacaoResponse criarTransacao(UUID usuarioId, TransacaoRequest request) {
        return transacaoService.criar(usuarioId, request);
    }

    @Transactional
    public TransacaoResponse atualizarTransacao(UUID usuarioId, UUID transacaoId, TransacaoRequest request) {
        return transacaoService.atualizar(usuarioId, transacaoId, request);
    }

    @Transactional
    public void excluirTransacao(UUID usuarioId, UUID transacaoId) {
        transacaoService.excluir(usuarioId, transacaoId);
    }

    public List<TransacaoFixaResponse> listarTransacoesFixas(UUID usuarioId) {
        return transacaoFixaService.listar(usuarioId);
    }

    @Transactional
    public TransacaoFixaResponse criarTransacaoFixa(UUID usuarioId, TransacaoFixaRequest request) {
        return transacaoFixaService.criar(usuarioId, request);
    }

    @Transactional
    public TransacaoFixaResponse atualizarTransacaoFixa(UUID usuarioId, UUID fixaId, TransacaoFixaRequest request) {
        return transacaoFixaService.atualizar(usuarioId, fixaId, request);
    }

    @Transactional
    public TransacaoFixaResponse alterarStatusTransacaoFixa(
        UUID usuarioId,
        UUID fixaId,
        TransacaoFixaStatusRequest request
    ) {
        return transacaoFixaService.alterarStatus(usuarioId, fixaId, request);
    }

    @Transactional
    public void excluirTransacaoFixa(UUID usuarioId, UUID fixaId) {
        transacaoFixaService.excluir(usuarioId, fixaId);
    }
}
