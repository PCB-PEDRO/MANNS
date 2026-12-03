package com.manns.api.service;

import com.manns.api.dto.OrcamentoRequest;
import com.manns.api.dto.OrcamentoResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.Categoria;
import com.manns.api.model.Orcamento;
import com.manns.api.model.Usuario;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrcamentoService {

    private final OrcamentoRepository orcamentoRepository;
    private final TransacaoRepository transacaoRepository;
    private final UsuarioService usuarioService;
    private final CategoriaService categoriaService;

    public OrcamentoService(
        OrcamentoRepository orcamentoRepository,
        TransacaoRepository transacaoRepository,
        UsuarioService usuarioService,
        CategoriaService categoriaService
    ) {
        this.orcamentoRepository = orcamentoRepository;
        this.transacaoRepository = transacaoRepository;
        this.usuarioService = usuarioService;
        this.categoriaService = categoriaService;
    }

    @Transactional(readOnly = true)
    public List<OrcamentoResponse> listar(UUID usuarioId, Integer mesParam, Integer anoParam) {
        LocalDate hoje = LocalDate.now();
        int mes = mesParam != null ? mesParam : hoje.getMonthValue();
        int ano = anoParam != null ? anoParam : hoje.getYear();
        validarCompetencia(mes, ano);

        Map<UUID, BigDecimal> gastos = carregarGastosPorCategoria(usuarioId, mes, ano);
        return orcamentoRepository.findByUsuarioIdAndMesAndAnoWithCategoria(usuarioId, mes, ano).stream()
            .map(o -> toResponse(o, gastos.getOrDefault(o.getCategoria().getId(), zero())))
            .toList();
    }

    @Transactional
    public OrcamentoResponse criar(UUID usuarioId, OrcamentoRequest request) {
        validarCompetencia(request.mes(), request.ano());
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);

        if (!"DESPESA".equals(categoria.getTipo())) {
            throw new BusinessRuleException("Orçamentos só podem ser definidos para categorias do tipo DESPESA.");
        }
        if (orcamentoRepository.existsByUsuarioIdAndCategoriaIdAndMesAndAno(
            usuarioId, categoria.getId(), request.mes(), request.ano())) {
            throw new BusinessRuleException("Já existe um orçamento cadastrado para esta categoria nesta competência.");
        }

        Orcamento orcamento = new Orcamento();
        orcamento.setUsuario(usuario);
        orcamento.setCategoria(categoria);
        orcamento.setMes(request.mes());
        orcamento.setAno(request.ano());
        orcamento.setLimiteMensal(request.limiteMensal().setScale(2, RoundingMode.HALF_UP));

        Orcamento salvo = orcamentoRepository.save(orcamento);
        Map<UUID, BigDecimal> gastos = carregarGastosPorCategoria(usuarioId, salvo.getMes(), salvo.getAno());
        return toResponse(salvo, gastos.getOrDefault(categoria.getId(), zero()));
    }

    @Transactional
    public OrcamentoResponse atualizar(UUID usuarioId, UUID orcamentoId, OrcamentoRequest request) {
        validarCompetencia(request.mes(), request.ano());
        Orcamento orcamento = orcamentoRepository.findByIdAndUsuarioId(orcamentoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Orçamento não encontrado."));

        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);
        if (!"DESPESA".equals(categoria.getTipo())) {
            throw new BusinessRuleException("Orçamentos só podem ser definidos para categorias do tipo DESPESA.");
        }
        if (orcamentoRepository.existsByUsuarioIdAndCategoriaIdAndMesAndAnoAndIdNot(
            usuarioId, categoria.getId(), request.mes(), request.ano(), orcamentoId)) {
            throw new BusinessRuleException("Já existe outro orçamento cadastrado para esta categoria nesta competência.");
        }

        orcamento.setCategoria(categoria);
        orcamento.setMes(request.mes());
        orcamento.setAno(request.ano());
        orcamento.setLimiteMensal(request.limiteMensal().setScale(2, RoundingMode.HALF_UP));

        Orcamento salvo = orcamentoRepository.save(orcamento);
        Map<UUID, BigDecimal> gastos = carregarGastosPorCategoria(usuarioId, salvo.getMes(), salvo.getAno());
        return toResponse(salvo, gastos.getOrDefault(categoria.getId(), zero()));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID orcamentoId) {
        Orcamento orcamento = orcamentoRepository.findByIdAndUsuarioId(orcamentoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Orçamento não encontrado."));
        orcamentoRepository.delete(orcamento);
    }

    private void validarCompetencia(int mes, int ano) {
        if (mes < 1 || mes > 12) {
            throw new BusinessRuleException("O mês deve estar entre 1 e 12.");
        }
        if (ano < 2024) {
            throw new BusinessRuleException("O ano deve ser maior ou igual a 2024.");
        }
    }

    private Map<UUID, BigDecimal> carregarGastosPorCategoria(UUID usuarioId, int mes, int ano) {
        YearMonth ym = YearMonth.of(ano, mes);
        List<Object[]> rows = transacaoRepository.sumDespesasPorCategoriaNoPeriodo(
            usuarioId, ym.atDay(1), ym.atEndOfMonth()
        );
        Map<UUID, BigDecimal> gastos = new HashMap<>();
        for (Object[] row : rows) {
            UUID catId = (UUID) row[0];
            BigDecimal soma = row[1] != null ? ((BigDecimal) row[1]).setScale(2, RoundingMode.HALF_UP) : zero();
            gastos.put(catId, soma);
        }
        return gastos;
    }

    private OrcamentoResponse toResponse(Orcamento o, BigDecimal valorGasto) {
        BigDecimal limite = o.getLimiteMensal().setScale(2, RoundingMode.HALF_UP);
        BigDecimal restante = limite.subtract(valorGasto).setScale(2, RoundingMode.HALF_UP);
        BigDecimal percentual = limite.compareTo(BigDecimal.ZERO) > 0
            ? valorGasto.multiply(BigDecimal.valueOf(100)).divide(limite, 2, RoundingMode.HALF_UP)
            : zero();

        return new OrcamentoResponse(
            o.getId(),
            o.getCategoria().getId(),
            o.getCategoria().getNome(),
            o.getCategoria().getCorHex(),
            o.getMes(),
            o.getAno(),
            limite,
            valorGasto,
            restante,
            percentual
        );
    }

    private BigDecimal zero() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }
}
