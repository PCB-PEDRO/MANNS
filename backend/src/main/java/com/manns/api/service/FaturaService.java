package com.manns.api.service;

import com.manns.api.dto.FaturaDetalheResponse;
import com.manns.api.dto.FaturaResumoDto;
import com.manns.api.dto.PagarFaturaRequest;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.Fatura;
import com.manns.api.model.Transacao;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.TransacaoRepository;
import jakarta.persistence.criteria.Join;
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
public class FaturaService {

    private static final Set<String> STATUS_PERMITIDOS = Set.of("ABERTA", "FECHADA", "PAGA");

    private final FaturaRepository faturaRepository;
    private final TransacaoRepository transacaoRepository;
    private final ContaBancariaService contaBancariaService;
    private final CartaoCreditoService cartaoCreditoService;

    public FaturaService(
        FaturaRepository faturaRepository,
        TransacaoRepository transacaoRepository,
        ContaBancariaService contaBancariaService,
        CartaoCreditoService cartaoCreditoService
    ) {
        this.faturaRepository = faturaRepository;
        this.transacaoRepository = transacaoRepository;
        this.contaBancariaService = contaBancariaService;
        this.cartaoCreditoService = cartaoCreditoService;
    }

    public YearMonth calcularCompetencia(LocalDate dataCompra, int diaFechamento) {
        YearMonth ym = YearMonth.from(dataCompra);
        return dataCompra.getDayOfMonth() >= diaFechamento ? ym.plusMonths(1) : ym;
    }

    public Fatura buscarOuCriarFaturaAberta(CartaoCredito cartao, LocalDate dataCompra) {
        YearMonth competencia = calcularCompetencia(dataCompra, cartao.getDiaFechamento());
        Fatura fatura = faturaRepository.findByCartaoCreditoIdAndMesAndAno(
            cartao.getId(),
            competencia.getMonthValue(),
            competencia.getYear()
        ).orElseGet(() -> {
            Fatura nova = new Fatura();
            nova.setCartaoCredito(cartao);
            nova.setMes(competencia.getMonthValue());
            nova.setAno(competencia.getYear());
            nova.setValorTotal(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            nova.setStatus("ABERTA");
            return faturaRepository.save(nova);
        });

        if ("PAGA".equals(fatura.getStatus())) {
            throw new BusinessRuleException(
                String.format("A fatura de %02d/%d já está paga e não aceita novos lançamentos.",
                    fatura.getMes(), fatura.getAno())
            );
        }

        return fatura;
    }

    @Transactional(readOnly = true)
    public List<FaturaResumoDto> listar(
        UUID usuarioId,
        UUID cartaoCreditoId,
        Integer mes,
        Integer ano,
        String status
    ) {
        if (cartaoCreditoId != null) {
            cartaoCreditoService.buscarEntidadeDoUsuario(usuarioId, cartaoCreditoId);
        }
        if (mes != null && (mes < 1 || mes > 12)) {
            throw new BusinessRuleException("O mês deve estar entre 1 e 12.");
        }
        String statusNormalizado = null;
        if (status != null && !status.isBlank()) {
            statusNormalizado = status.trim().toUpperCase();
            if (!STATUS_PERMITIDOS.contains(statusNormalizado)) {
                throw new BusinessRuleException("Status de fatura inválido. Valores permitidos: ABERTA, FECHADA ou PAGA.");
            }
        }

        final String finalStatus = statusNormalizado;
        Specification<Fatura> spec = (root, query, cb) -> {
            Join<Fatura, CartaoCredito> cartaoJoin = root.join("cartaoCredito");
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(cartaoJoin.get("usuario").get("id"), usuarioId));
            if (cartaoCreditoId != null) {
                predicates.add(cb.equal(cartaoJoin.get("id"), cartaoCreditoId));
            }
            if (mes != null) {
                predicates.add(cb.equal(root.get("mes"), mes));
            }
            if (ano != null) {
                predicates.add(cb.equal(root.get("ano"), ano));
            }
            if (finalStatus != null) {
                predicates.add(cb.equal(root.get("status"), finalStatus));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Order.desc("ano"), Sort.Order.desc("mes"));
        return faturaRepository.findAll(spec, sort).stream()
            .map(this::toResumoDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public FaturaDetalheResponse buscarDetalhes(UUID usuarioId, UUID faturaId) {
        Fatura fatura = faturaRepository.findByIdAndUsuarioIdWithCartao(faturaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Fatura não encontrada."));
        return toDetalheResponse(fatura);
    }

    @Transactional
    public FaturaDetalheResponse pagarFatura(UUID usuarioId, UUID faturaId, PagarFaturaRequest request) {
        Fatura fatura = faturaRepository.findByIdAndUsuarioIdWithCartao(faturaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Fatura não encontrada."));

        if ("PAGA".equals(fatura.getStatus())) {
            throw new BusinessRuleException("Esta fatura já está paga.");
        }
        if (fatura.getValorTotal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Não é possível pagar uma fatura com valor zerado.");
        }

        UUID contaId = resolverContaPagamentoId(fatura, request);
        contaBancariaService.debitarSaldo(usuarioId, contaId, fatura.getValorTotal());

        fatura.setStatus("PAGA");
        faturaRepository.save(fatura);

        List<Transacao> transacoes = transacaoRepository.findByFaturaIdWithRelations(fatura.getId());
        if (!transacoes.isEmpty()) {
            transacoes.forEach(t -> t.setStatus("PAGO"));
            transacaoRepository.saveAll(transacoes);
        }

        return toDetalheResponse(fatura, transacoes);
    }

    private UUID resolverContaPagamentoId(Fatura fatura, PagarFaturaRequest request) {
        if (request != null && request.contaId() != null) {
            return request.contaId();
        }
        if (fatura.getCartaoCredito().getContaDebito() != null) {
            return fatura.getCartaoCredito().getContaDebito().getId();
        }
        throw new BusinessRuleException("Informe a conta bancária de origem para o pagamento da fatura.");
    }

    private FaturaResumoDto toResumoDto(Fatura fatura) {
        CartaoCredito cartao = fatura.getCartaoCredito();
        return new FaturaResumoDto(
            fatura.getId(),
            cartao.getId(),
            cartao.getNomeCartao(),
            cartao.getBandeira(),
            cartao.getCorHex(),
            cartao.getLimiteTotal(),
            fatura.getMes(),
            fatura.getAno(),
            fatura.getValorTotal(),
            fatura.getStatus(),
            cartao.getDiaFechamento(),
            cartao.getDiaVencimento()
        );
    }

    private FaturaDetalheResponse toDetalheResponse(Fatura fatura) {
        List<Transacao> transacoes = transacaoRepository.findByFaturaIdWithRelations(fatura.getId());
        return toDetalheResponse(fatura, transacoes);
    }

    private FaturaDetalheResponse toDetalheResponse(Fatura fatura, List<Transacao> transacoes) {
        CartaoCredito cartao = fatura.getCartaoCredito();
        List<TransacaoResponse> transacoesDto = transacoes.stream()
            .map(TransacaoService::mapToResponse)
            .toList();

        return new FaturaDetalheResponse(
            fatura.getId(),
            cartao.getId(),
            cartao.getNomeCartao(),
            cartao.getBandeira(),
            cartao.getCorHex(),
            cartao.getLimiteTotal(),
            fatura.getMes(),
            fatura.getAno(),
            fatura.getValorTotal(),
            fatura.getStatus(),
            cartao.getDiaFechamento(),
            cartao.getDiaVencimento(),
            transacoesDto
        );
    }
}
