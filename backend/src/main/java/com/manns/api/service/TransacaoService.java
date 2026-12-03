package com.manns.api.service;

import com.manns.api.dto.TransacaoRequest;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.Categoria;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.Fatura;
import com.manns.api.model.Transacao;
import com.manns.api.model.Usuario;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.TransacaoRepository;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TransacaoService {

    private static final Set<String> TIPOS_PERMITIDOS = Set.of("RECEITA", "DESPESA");
    private static final Set<String> STATUS_PERMITIDOS = Set.of("PAGO", "PENDENTE", "ESTIMADO");

    private final TransacaoRepository transacaoRepository;
    private final FaturaRepository faturaRepository;
    private final UsuarioService usuarioService;
    private final ContaBancariaService contaBancariaService;
    private final CartaoCreditoService cartaoCreditoService;
    private final CategoriaService categoriaService;
    private final FaturaService faturaService;

    public TransacaoService(
        TransacaoRepository transacaoRepository,
        FaturaRepository faturaRepository,
        UsuarioService usuarioService,
        ContaBancariaService contaBancariaService,
        CartaoCreditoService cartaoCreditoService,
        CategoriaService categoriaService,
        FaturaService faturaService
    ) {
        this.transacaoRepository = transacaoRepository;
        this.faturaRepository = faturaRepository;
        this.usuarioService = usuarioService;
        this.contaBancariaService = contaBancariaService;
        this.cartaoCreditoService = cartaoCreditoService;
        this.categoriaService = categoriaService;
        this.faturaService = faturaService;
    }

    @Transactional(readOnly = true)
    public List<TransacaoResponse> listar(
        UUID usuarioId,
        Integer mes,
        Integer ano,
        String tipo,
        UUID contaId,
        UUID cartaoCreditoId,
        UUID categoriaId
    ) {
        if (mes != null && (mes < 1 || mes > 12)) {
            throw new BusinessRuleException("O mês deve estar entre 1 e 12.");
        }
        if (ano != null && (ano < 2000 || ano > 2100)) {
            throw new BusinessRuleException("O ano informado é inválido.");
        }

        final String tipoNormalizado = (tipo != null && !tipo.isBlank()) ? validarTipo(tipo) : null;
        final LocalDate inicio;
        final LocalDate fim;
        if (mes != null) {
            int anoFiltro = ano != null ? ano : LocalDate.now().getYear();
            YearMonth ym = YearMonth.of(anoFiltro, mes);
            inicio = ym.atDay(1);
            fim = ym.atEndOfMonth();
        } else if (ano != null) {
            inicio = LocalDate.of(ano, 1, 1);
            fim = LocalDate.of(ano, 12, 31);
        } else {
            inicio = null;
            fim = null;
        }

        Specification<Transacao> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("usuario").get("id"), usuarioId));
            if (inicio != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("dataTransacao"), inicio));
                predicates.add(cb.lessThanOrEqualTo(root.get("dataTransacao"), fim));
            }
            if (tipoNormalizado != null) {
                predicates.add(cb.equal(root.get("tipo"), tipoNormalizado));
            }
            if (contaId != null) {
                predicates.add(cb.equal(root.get("conta").get("id"), contaId));
            }
            if (cartaoCreditoId != null) {
                predicates.add(cb.equal(root.get("cartaoCredito").get("id"), cartaoCreditoId));
            }
            if (categoriaId != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Order.desc("dataTransacao"), Sort.Order.desc("criadoEm"));
        return transacaoRepository.findAll(spec, sort).stream()
            .map(TransacaoService::mapToResponse)
            .toList();
    }

    @Transactional
    public TransacaoResponse criar(UUID usuarioId, TransacaoRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        Transacao transacao = new Transacao();
        transacao.setUsuario(usuario);
        aplicarDadosEImpacto(usuarioId, transacao, request);
        return mapToResponse(transacaoRepository.save(transacao));
    }

    @Transactional
    public TransacaoResponse atualizar(UUID usuarioId, UUID transacaoId, TransacaoRequest request) {
        Transacao transacao = transacaoRepository.findByIdAndUsuarioId(transacaoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Transação não encontrada."));

        if (transacao.getCompraParcelada() != null && request.contaId() != null) {
            throw new BusinessRuleException("Parcelas de compra parcelada devem permanecer vinculadas a um cartão de crédito.");
        }

        reverterImpactoAnterior(transacao);
        aplicarDadosEImpacto(usuarioId, transacao, request);
        return mapToResponse(transacaoRepository.save(transacao));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID transacaoId) {
        Transacao transacao = transacaoRepository.findByIdAndUsuarioId(transacaoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Transação não encontrada."));

        reverterImpactoAnterior(transacao);
        transacaoRepository.delete(transacao);
    }

    private void aplicarDadosEImpacto(UUID usuarioId, Transacao transacao, TransacaoRequest request) {
        boolean temConta = request.contaId() != null;
        boolean temCartao = request.cartaoCreditoId() != null;
        if (temConta == temCartao) {
            throw new BusinessRuleException(
                "Informe exclusivamente a conta bancária (contaId) ou o cartão de crédito (cartaoCreditoId) de origem."
            );
        }

        String tipoNormalizado = validarTipo(request.tipo());
        BigDecimal valor = request.valor().setScale(2, RoundingMode.HALF_UP);
        LocalDate dataTransacao = request.dataTransacao() != null ? request.dataTransacao() : LocalDate.now();
        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);

        transacao.setCategoria(categoria);
        transacao.setTipo(tipoNormalizado);
        transacao.setValor(valor);
        transacao.setDescricao(request.descricao().trim());
        transacao.setDataTransacao(dataTransacao);

        if (temConta) {
            ContaBancaria conta = contaBancariaService.buscarEntidadeDoUsuario(usuarioId, request.contaId());
            String status = normalizarStatus(request.status(), "PAGO");
            transacao.setConta(conta);
            transacao.setCartaoCredito(null);
            transacao.setFatura(null);
            transacao.setStatus(status);

            if ("PAGO".equals(status)) {
                contaBancariaService.aplicarMovimentacao(conta, tipoNormalizado, valor);
            }
        } else {
            if (!"DESPESA".equals(tipoNormalizado)) {
                throw new BusinessRuleException("Lançamentos em cartão de crédito devem ser exclusivamente do tipo DESPESA.");
            }
            CartaoCredito cartao = cartaoCreditoService.buscarEntidadeDoUsuario(usuarioId, request.cartaoCreditoId());
            Fatura fatura = faturaService.buscarOuCriarFaturaAberta(cartao, dataTransacao);
            String status = normalizarStatus(request.status(), "PENDENTE");

            transacao.setConta(null);
            transacao.setCartaoCredito(cartao);
            transacao.setFatura(fatura);
            transacao.setStatus(status);

            fatura.setValorTotal(fatura.getValorTotal().add(valor).setScale(2, RoundingMode.HALF_UP));
            faturaRepository.save(fatura);
        }
    }

    private void reverterImpactoAnterior(Transacao transacao) {
        if (transacao.getConta() != null) {
            if ("PAGO".equals(transacao.getStatus())) {
                contaBancariaService.reverterMovimentacao(
                    transacao.getConta(),
                    transacao.getTipo(),
                    transacao.getValor()
                );
            }
        } else if (transacao.getCartaoCredito() != null && transacao.getFatura() != null) {
            Fatura faturaAnterior = transacao.getFatura();
            if ("PAGA".equals(faturaAnterior.getStatus())) {
                throw new BusinessRuleException(
                    "Não é possível alterar ou excluir transação vinculada a uma fatura já paga."
                );
            }
            BigDecimal novoTotal = faturaAnterior.getValorTotal()
                .subtract(transacao.getValor())
                .max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
            faturaAnterior.setValorTotal(novoTotal);
            faturaRepository.save(faturaAnterior);
        }
    }

    private String validarTipo(String tipo) {
        String normalizado = tipo.trim().toUpperCase();
        if (!TIPOS_PERMITIDOS.contains(normalizado)) {
            throw new BusinessRuleException("Tipo de transação inválido. Valores permitidos: RECEITA ou DESPESA.");
        }
        return normalizado;
    }

    private String normalizarStatus(String status, String defaultValue) {
        if (status == null || status.isBlank()) {
            return defaultValue;
        }
        String normalizado = status.trim().toUpperCase();
        if (!STATUS_PERMITIDOS.contains(normalizado)) {
            throw new BusinessRuleException("Status inválido. Valores permitidos: PAGO, PENDENTE ou ESTIMADO.");
        }
        return normalizado;
    }

    public static TransacaoResponse mapToResponse(Transacao t) {
        return new TransacaoResponse(
            t.getId(),
            t.getConta() != null ? t.getConta().getId() : null,
            t.getConta() != null ? t.getConta().getNomeBanco() : null,
            t.getCartaoCredito() != null ? t.getCartaoCredito().getId() : null,
            t.getCartaoCredito() != null ? t.getCartaoCredito().getNomeCartao() : null,
            t.getFatura() != null ? t.getFatura().getId() : null,
            t.getCategoria().getId(),
            t.getCategoria().getNome(),
            t.getCategoria().getCorHex(),
            t.getCompraParcelada() != null ? t.getCompraParcelada().getId() : null,
            t.getTipo(),
            t.getValor(),
            t.getDescricao(),
            t.getNumeroParcela(),
            t.getTotalParcelas(),
            t.getDataTransacao(),
            t.getStatus(),
            t.getCriadoEm()
        );
    }
}
