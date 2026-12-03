package com.manns.api.facade;

import com.manns.api.dto.AporteMetaRequest;
import com.manns.api.dto.AtivoBolsaRequest;
import com.manns.api.dto.AtivoBolsaResponse;
import com.manns.api.dto.CarteiraInvestimentosResponse;
import com.manns.api.dto.MetaFinanceiraRequest;
import com.manns.api.dto.MetaFinanceiraResponse;
import com.manns.api.dto.OrcamentoRequest;
import com.manns.api.dto.OrcamentoResponse;
import com.manns.api.service.InvestimentoService;
import com.manns.api.service.MetaFinanceiraService;
import com.manns.api.service.OrcamentoService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PlanejamentoFacade {

    private final OrcamentoService orcamentoService;
    private final MetaFinanceiraService metaFinanceiraService;
    private final InvestimentoService investimentoService;

    public PlanejamentoFacade(
        OrcamentoService orcamentoService,
        MetaFinanceiraService metaFinanceiraService,
        InvestimentoService investimentoService
    ) {
        this.orcamentoService = orcamentoService;
        this.metaFinanceiraService = metaFinanceiraService;
        this.investimentoService = investimentoService;
    }

    public List<OrcamentoResponse> listarOrcamentos(UUID usuarioId, Integer mes, Integer ano) {
        return orcamentoService.listar(usuarioId, mes, ano);
    }

    @Transactional
    public OrcamentoResponse criarOrcamento(UUID usuarioId, OrcamentoRequest request) {
        return orcamentoService.criar(usuarioId, request);
    }

    @Transactional
    public OrcamentoResponse atualizarOrcamento(UUID usuarioId, UUID id, OrcamentoRequest request) {
        return orcamentoService.atualizar(usuarioId, id, request);
    }

    @Transactional
    public void excluirOrcamento(UUID usuarioId, UUID id) {
        orcamentoService.excluir(usuarioId, id);
    }

    public List<MetaFinanceiraResponse> listarMetas(UUID usuarioId) {
        return metaFinanceiraService.listar(usuarioId);
    }

    @Transactional
    public MetaFinanceiraResponse criarMeta(UUID usuarioId, MetaFinanceiraRequest request) {
        return metaFinanceiraService.criar(usuarioId, request);
    }

    @Transactional
    public MetaFinanceiraResponse atualizarMeta(UUID usuarioId, UUID id, MetaFinanceiraRequest request) {
        return metaFinanceiraService.atualizar(usuarioId, id, request);
    }

    @Transactional
    public MetaFinanceiraResponse aportarMeta(UUID usuarioId, UUID id, AporteMetaRequest request) {
        return metaFinanceiraService.aportar(usuarioId, id, request);
    }

    @Transactional
    public void excluirMeta(UUID usuarioId, UUID id) {
        metaFinanceiraService.excluir(usuarioId, id);
    }

    public CarteiraInvestimentosResponse listarCarteira(UUID usuarioId) {
        return investimentoService.listarCarteira(usuarioId);
    }

    @Transactional
    public AtivoBolsaResponse criarAtivo(UUID usuarioId, AtivoBolsaRequest request) {
        return investimentoService.criar(usuarioId, request);
    }

    @Transactional
    public AtivoBolsaResponse atualizarAtivo(UUID usuarioId, UUID id, AtivoBolsaRequest request) {
        return investimentoService.atualizar(usuarioId, id, request);
    }

    @Transactional
    public void excluirAtivo(UUID usuarioId, UUID id) {
        investimentoService.excluir(usuarioId, id);
    }
}
