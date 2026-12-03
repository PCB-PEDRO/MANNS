package com.manns.api.service;

import com.manns.api.dto.AtivoBolsaRequest;
import com.manns.api.dto.AtivoBolsaResponse;
import com.manns.api.dto.CarteiraInvestimentosResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.AtivoBolsa;
import com.manns.api.model.Usuario;
import com.manns.api.repository.AtivoBolsaRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InvestimentoService {

    private static final Set<String> TIPOS_PERMITIDOS = Set.of("ACAO", "FII", "ETF");

    private final AtivoBolsaRepository ativoBolsaRepository;
    private final UsuarioService usuarioService;

    public InvestimentoService(AtivoBolsaRepository ativoBolsaRepository, UsuarioService usuarioService) {
        this.ativoBolsaRepository = ativoBolsaRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public CarteiraInvestimentosResponse listarCarteira(UUID usuarioId) {
        List<AtivoBolsaResponse> ativos = ativoBolsaRepository.findByUsuarioIdOrderByTickerAsc(usuarioId).stream()
            .map(this::toResponse)
            .toList();

        BigDecimal totalInvestido = ativos.stream()
            .map(AtivoBolsaResponse::valorInvestido)
            .reduce(zero2(), BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);

        BigDecimal patrimonioAtual = ativos.stream()
            .map(AtivoBolsaResponse::valorAtual)
            .reduce(zero2(), BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);

        BigDecimal lucroPrejuizoTotal = patrimonioAtual.subtract(totalInvestido).setScale(2, RoundingMode.HALF_UP);
        BigDecimal rentabilidadeTotal = totalInvestido.compareTo(BigDecimal.ZERO) > 0
            ? lucroPrejuizoTotal.multiply(BigDecimal.valueOf(100)).divide(totalInvestido, 2, RoundingMode.HALF_UP)
            : zero2();

        BigDecimal proventoMensalTotal = ativos.stream()
            .map(AtivoBolsaResponse::proventoMensalEstimado)
            .reduce(zero2(), BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);

        return new CarteiraInvestimentosResponse(
            ativos,
            totalInvestido,
            patrimonioAtual,
            lucroPrejuizoTotal,
            rentabilidadeTotal,
            proventoMensalTotal
        );
    }

    @Transactional
    public AtivoBolsaResponse criar(UUID usuarioId, AtivoBolsaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        String ticker = request.ticker().trim().toUpperCase();
        String tipo = validarTipo(request.tipo());

        if (ativoBolsaRepository.existsByUsuarioIdAndTicker(usuarioId, ticker)) {
            throw new BusinessRuleException("Já existe um ativo cadastrado com o ticker " + ticker + ".");
        }

        AtivoBolsa ativo = new AtivoBolsa();
        ativo.setUsuario(usuario);
        ativo.setTicker(ticker);
        ativo.setNomeAtivo(request.nomeAtivo().trim());
        ativo.setTipo(tipo);
        ativo.setQuantidadeCotas(request.quantidadeCotas());
        ativo.setPrecoMedioCota(request.precoMedioCota().setScale(2, RoundingMode.HALF_UP));
        ativo.setCotacaoAtual(request.cotacaoAtual().setScale(2, RoundingMode.HALF_UP));
        ativo.setProventoMensalCota(request.proventoMensalCota() != null
            ? request.proventoMensalCota().setScale(4, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP));

        return toResponse(ativoBolsaRepository.save(ativo));
    }

    @Transactional
    public AtivoBolsaResponse atualizar(UUID usuarioId, UUID ativoId, AtivoBolsaRequest request) {
        AtivoBolsa ativo = buscarEntidadeDoUsuario(usuarioId, ativoId);
        String ticker = request.ticker().trim().toUpperCase();
        String tipo = validarTipo(request.tipo());

        if (ativoBolsaRepository.existsByUsuarioIdAndTickerAndIdNot(usuarioId, ticker, ativoId)) {
            throw new BusinessRuleException("Já existe outro ativo cadastrado com o ticker " + ticker + ".");
        }

        ativo.setTicker(ticker);
        ativo.setNomeAtivo(request.nomeAtivo().trim());
        ativo.setTipo(tipo);
        ativo.setQuantidadeCotas(request.quantidadeCotas());
        ativo.setPrecoMedioCota(request.precoMedioCota().setScale(2, RoundingMode.HALF_UP));
        ativo.setCotacaoAtual(request.cotacaoAtual().setScale(2, RoundingMode.HALF_UP));
        ativo.setProventoMensalCota(request.proventoMensalCota() != null
            ? request.proventoMensalCota().setScale(4, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP));

        return toResponse(ativoBolsaRepository.save(ativo));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID ativoId) {
        AtivoBolsa ativo = buscarEntidadeDoUsuario(usuarioId, ativoId);
        ativoBolsaRepository.delete(ativo);
    }

    private AtivoBolsa buscarEntidadeDoUsuario(UUID usuarioId, UUID ativoId) {
        return ativoBolsaRepository.findByIdAndUsuarioId(ativoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Ativo não encontrado."));
    }

    private String validarTipo(String tipo) {
        String normalizado = tipo.trim().toUpperCase();
        if (!TIPOS_PERMITIDOS.contains(normalizado)) {
            throw new BusinessRuleException("Tipo de ativo inválido. Valores permitidos: ACAO, FII ou ETF.");
        }
        return normalizado;
    }

    private AtivoBolsaResponse toResponse(AtivoBolsa ativo) {
        BigDecimal cotas = BigDecimal.valueOf(ativo.getQuantidadeCotas());
        BigDecimal valorInvestido = ativo.getPrecoMedioCota().multiply(cotas).setScale(2, RoundingMode.HALF_UP);
        BigDecimal valorAtual = ativo.getCotacaoAtual().multiply(cotas).setScale(2, RoundingMode.HALF_UP);
        BigDecimal lucroPrejuizo = valorAtual.subtract(valorInvestido).setScale(2, RoundingMode.HALF_UP);
        BigDecimal rentabilidade = valorInvestido.compareTo(BigDecimal.ZERO) > 0
            ? lucroPrejuizo.multiply(BigDecimal.valueOf(100)).divide(valorInvestido, 2, RoundingMode.HALF_UP)
            : zero2();
        BigDecimal proventoEstimado = ativo.getProventoMensalCota().multiply(cotas).setScale(2, RoundingMode.HALF_UP);

        return new AtivoBolsaResponse(
            ativo.getId(),
            ativo.getTicker(),
            ativo.getNomeAtivo(),
            ativo.getTipo(),
            ativo.getQuantidadeCotas(),
            ativo.getPrecoMedioCota(),
            ativo.getCotacaoAtual(),
            ativo.getProventoMensalCota(),
            valorInvestido,
            valorAtual,
            lucroPrejuizo,
            rentabilidade,
            proventoEstimado
        );
    }

    private BigDecimal zero2() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }
}
