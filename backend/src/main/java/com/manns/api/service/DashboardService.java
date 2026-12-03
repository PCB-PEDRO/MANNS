package com.manns.api.service;

import com.manns.api.dto.BibliotecaResumoDto;
import com.manns.api.dto.ContaResumoDto;
import com.manns.api.dto.DashboardResponse;
import com.manns.api.dto.FaturaResumoDto;
import com.manns.api.dto.OrcamentoResumoDto;
import com.manns.api.dto.TransacaoResumoDto;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.CarteirinhaRu;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.Fatura;
import com.manns.api.model.Orcamento;
import com.manns.api.model.Transacao;
import com.manns.api.repository.CarteirinhaRuRepository;
import com.manns.api.repository.ContaBancariaRepository;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.LivroBibliotecaRepository;
import com.manns.api.repository.MultaBibliotecaRepository;
import com.manns.api.repository.OrcamentoRepository;
import com.manns.api.repository.TransacaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final ContaBancariaRepository contaBancariaRepository;
    private final TransacaoRepository transacaoRepository;
    private final FaturaRepository faturaRepository;
    private final OrcamentoRepository orcamentoRepository;
    private final CarteirinhaRuRepository carteirinhaRuRepository;
    private final LivroBibliotecaRepository livroBibliotecaRepository;
    private final MultaBibliotecaRepository multaBibliotecaRepository;

    public DashboardService(
        ContaBancariaRepository contaBancariaRepository,
        TransacaoRepository transacaoRepository,
        FaturaRepository faturaRepository,
        OrcamentoRepository orcamentoRepository,
        CarteirinhaRuRepository carteirinhaRuRepository,
        LivroBibliotecaRepository livroBibliotecaRepository,
        MultaBibliotecaRepository multaBibliotecaRepository
    ) {
        this.contaBancariaRepository = contaBancariaRepository;
        this.transacaoRepository = transacaoRepository;
        this.faturaRepository = faturaRepository;
        this.orcamentoRepository = orcamentoRepository;
        this.carteirinhaRuRepository = carteirinhaRuRepository;
        this.livroBibliotecaRepository = livroBibliotecaRepository;
        this.multaBibliotecaRepository = multaBibliotecaRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse montarDashboard(UUID usuarioId, Integer mesParam, Integer anoParam) {
        LocalDate hoje = LocalDate.now();
        int mes = mesParam != null ? mesParam : hoje.getMonthValue();
        int ano = anoParam != null ? anoParam : hoje.getYear();

        if (mes < 1 || mes > 12) {
            throw new BusinessRuleException("O mês deve estar entre 1 e 12.");
        }
        if (ano < 2000 || ano > 2100) {
            throw new BusinessRuleException("O ano informado é inválido.");
        }

        YearMonth competencia = YearMonth.of(ano, mes);
        LocalDate inicio = competencia.atDay(1);
        LocalDate fim = competencia.atEndOfMonth();

        List<ContaBancaria> contasEntity = contaBancariaRepository.findByUsuarioIdOrderByNomeBancoAsc(usuarioId);
        List<ContaResumoDto> contas = contasEntity.stream()
            .map(c -> new ContaResumoDto(
                c.getId(),
                c.getNomeBanco(),
                c.getSaldoDisponivel(),
                c.getTipo(),
                c.getCorHex()
            ))
            .toList();

        BigDecimal saldoTotalContas = contasEntity.stream()
            .map(ContaBancaria::getSaldoDisponivel)
            .reduce(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP), BigDecimal::add);

        BigDecimal receitasMes = normalizarDecimal(
            transacaoRepository.sumValorByUsuarioIdAndTipoAndPeriodo(usuarioId, "RECEITA", inicio, fim)
        );
        BigDecimal despesasMes = normalizarDecimal(
            transacaoRepository.sumValorByUsuarioIdAndTipoAndPeriodo(usuarioId, "DESPESA", inicio, fim)
        );
        BigDecimal balancoMes = receitasMes.subtract(despesasMes);

        List<Fatura> faturasEntity = faturaRepository.findFaturasAbertasByUsuarioAndCompetencia(usuarioId, mes, ano);
        List<FaturaResumoDto> faturasAbertas = faturasEntity.stream()
            .map(f -> {
                CartaoCredito cartao = f.getCartaoCredito();
                return new FaturaResumoDto(
                    f.getId(),
                    cartao.getId(),
                    cartao.getNomeCartao(),
                    cartao.getBandeira(),
                    cartao.getCorHex(),
                    cartao.getLimiteTotal(),
                    f.getMes(),
                    f.getAno(),
                    f.getValorTotal(),
                    f.getStatus(),
                    cartao.getDiaFechamento(),
                    cartao.getDiaVencimento()
                );
            })
            .toList();

        BigDecimal faturasAbertasTotal = faturasEntity.stream()
            .map(Fatura::getValorTotal)
            .reduce(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP), BigDecimal::add);

        Map<UUID, BigDecimal> gastosPorCategoria = new HashMap<>();
        for (Object[] row : transacaoRepository.sumDespesasPorCategoriaNoPeriodo(usuarioId, inicio, fim)) {
            UUID categoriaId = (UUID) row[0];
            BigDecimal soma = normalizarDecimal((BigDecimal) row[1]);
            gastosPorCategoria.put(categoriaId, soma);
        }

        List<Orcamento> orcamentosEntity = orcamentoRepository.findByUsuarioIdAndMesAndAnoWithCategoria(usuarioId, mes, ano);
        List<OrcamentoResumoDto> orcamentosResumo = orcamentosEntity.stream()
            .map(o -> {
                BigDecimal gastoReal = gastosPorCategoria.getOrDefault(
                    o.getCategoria().getId(),
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                );
                BigDecimal restante = o.getLimiteMensal().subtract(gastoReal);
                return new OrcamentoResumoDto(
                    o.getId(),
                    o.getCategoria().getId(),
                    o.getCategoria().getNome(),
                    o.getCategoria().getCorHex(),
                    o.getMes(),
                    o.getAno(),
                    o.getLimiteMensal(),
                    gastoReal,
                    restante
                );
            })
            .toList();

        BigDecimal saldoRu = carteirinhaRuRepository.findFirstByUsuarioIdOrderByAtualizadoEmDesc(usuarioId)
            .map(CarteirinhaRu::getSaldoAtual)
            .map(this::normalizarDecimal)
            .orElse(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));

        long livrosEmprestados = livroBibliotecaRepository.countByUsuarioIdAndStatus(usuarioId, "EMPRESTADO");
        long livrosAtrasados = livroBibliotecaRepository.countByUsuarioIdAndStatus(usuarioId, "ATRASADO");
        BigDecimal totalMultasPendentes = normalizarDecimal(
            multaBibliotecaRepository.sumValorPendenteByUsuarioId(usuarioId)
        );
        BibliotecaResumoDto bibliotecaResumo = new BibliotecaResumoDto(
            livrosEmprestados,
            livrosAtrasados,
            livrosEmprestados + livrosAtrasados,
            totalMultasPendentes
        );

        List<Transacao> ultimasEntity = transacaoRepository.findUltimasTransacoesByUsuarioId(
            usuarioId,
            PageRequest.of(0, 5)
        );
        List<TransacaoResumoDto> ultimasTransacoes = ultimasEntity.stream()
            .map(t -> new TransacaoResumoDto(
                t.getId(),
                t.getTipo(),
                t.getValor(),
                t.getDescricao(),
                t.getDataTransacao(),
                t.getStatus(),
                t.getCategoria().getNome(),
                t.getCategoria().getCorHex(),
                t.getNumeroParcela(),
                t.getTotalParcelas()
            ))
            .toList();

        return new DashboardResponse(
            mes,
            ano,
            saldoTotalContas,
            contas,
            receitasMes,
            despesasMes,
            balancoMes,
            faturasAbertasTotal,
            faturasAbertas,
            orcamentosResumo,
            saldoRu,
            bibliotecaResumo,
            ultimasTransacoes
        );
    }

    private BigDecimal normalizarDecimal(BigDecimal valor) {
        if (valor == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return valor.setScale(2, RoundingMode.HALF_UP);
    }
}
