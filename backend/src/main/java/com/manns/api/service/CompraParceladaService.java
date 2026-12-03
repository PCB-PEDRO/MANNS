package com.manns.api.service;

import com.manns.api.dto.CompraParceladaRequest;
import com.manns.api.dto.CompraParceladaResponse;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.Categoria;
import com.manns.api.model.CompraParcelada;
import com.manns.api.model.Fatura;
import com.manns.api.model.Transacao;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CompraParceladaRepository;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.TransacaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompraParceladaService {

    private final CompraParceladaRepository compraParceladaRepository;
    private final TransacaoRepository transacaoRepository;
    private final FaturaRepository faturaRepository;
    private final UsuarioService usuarioService;
    private final CartaoCreditoService cartaoCreditoService;
    private final CategoriaService categoriaService;
    private final FaturaService faturaService;

    public CompraParceladaService(
        CompraParceladaRepository compraParceladaRepository,
        TransacaoRepository transacaoRepository,
        FaturaRepository faturaRepository,
        UsuarioService usuarioService,
        CartaoCreditoService cartaoCreditoService,
        CategoriaService categoriaService,
        FaturaService faturaService
    ) {
        this.compraParceladaRepository = compraParceladaRepository;
        this.transacaoRepository = transacaoRepository;
        this.faturaRepository = faturaRepository;
        this.usuarioService = usuarioService;
        this.cartaoCreditoService = cartaoCreditoService;
        this.categoriaService = categoriaService;
        this.faturaService = faturaService;
    }

    @Transactional(readOnly = true)
    public List<CompraParceladaResponse> listar(UUID usuarioId) {
        return compraParceladaRepository.findByUsuarioIdWithRelations(usuarioId).stream()
            .map(cp -> {
                List<TransacaoResponse> parcelas = transacaoRepository
                    .findByCompraParceladaIdOrderByNumeroParcelaAsc(cp.getId())
                    .stream()
                    .map(TransacaoService::mapToResponse)
                    .toList();
                return toResponse(cp, parcelas);
            })
            .toList();
    }

    @Transactional
    public CompraParceladaResponse criar(UUID usuarioId, CompraParceladaRequest request) {
        if (request.totalParcelas() == null || request.totalParcelas() < 2) {
            throw new BusinessRuleException("O número de parcelas deve ser no mínimo 2.");
        }
        if (request.valorTotal() == null || request.valorTotal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("O valor total da compra parcelada deve ser maior que zero.");
        }

        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        CartaoCredito cartao = cartaoCreditoService.buscarEntidadeDoUsuario(usuarioId, request.cartaoCreditoId());
        Categoria categoria = categoriaService.buscarDisponivelParaUsuario(request.categoriaId(), usuarioId);

        LocalDate dataCompra = request.dataCompra() != null ? request.dataCompra() : LocalDate.now();
        BigDecimal valorTotal = request.valorTotal().setScale(2, RoundingMode.HALF_UP);
        int totalParcelas = request.totalParcelas();
        String descricaoBase = request.descricao().trim();

        CompraParcelada compraParcelada = new CompraParcelada();
        compraParcelada.setUsuario(usuario);
        compraParcelada.setCartaoCredito(cartao);
        compraParcelada.setCategoria(categoria);
        compraParcelada.setDescricao(descricaoBase);
        compraParcelada.setValorTotal(valorTotal);
        compraParcelada.setTotalParcelas(totalParcelas);
        compraParcelada.setDataCompra(dataCompra);
        compraParcelada = compraParceladaRepository.save(compraParcelada);

        BigDecimal divisor = BigDecimal.valueOf(totalParcelas);
        BigDecimal valorBase = valorTotal.divide(divisor, 2, RoundingMode.HALF_UP);
        BigDecimal diferencaCentavos = valorTotal.subtract(valorBase.multiply(divisor));
        BigDecimal valorPrimeiraParcela = valorBase.add(diferencaCentavos).setScale(2, RoundingMode.HALF_UP);

        List<Transacao> parcelasGeradas = new ArrayList<>(totalParcelas);
        for (int i = 1; i <= totalParcelas; i++) {
            LocalDate dataParcela = dataCompra.plusMonths(i - 1L);
            Fatura fatura = faturaService.buscarOuCriarFaturaAberta(cartao, dataParcela);
            BigDecimal valorParcela = (i == 1) ? valorPrimeiraParcela : valorBase;

            Transacao parcela = new Transacao();
            parcela.setUsuario(usuario);
            parcela.setCartaoCredito(cartao);
            parcela.setFatura(fatura);
            parcela.setCategoria(categoria);
            parcela.setCompraParcelada(compraParcelada);
            parcela.setTipo("DESPESA");
            parcela.setValor(valorParcela);
            parcela.setDescricao(formatarDescricaoParcela(descricaoBase, i, totalParcelas));
            parcela.setNumeroParcela(i);
            parcela.setTotalParcelas(totalParcelas);
            parcela.setDataTransacao(dataParcela);
            parcela.setStatus(i == 1 ? "PENDENTE" : "ESTIMADO");

            parcelasGeradas.add(transacaoRepository.save(parcela));

            fatura.setValorTotal(fatura.getValorTotal().add(valorParcela).setScale(2, RoundingMode.HALF_UP));
            faturaRepository.save(fatura);
        }

        List<TransacaoResponse> parcelasDto = parcelasGeradas.stream()
            .map(TransacaoService::mapToResponse)
            .toList();

        return toResponse(compraParcelada, parcelasDto);
    }

    private String formatarDescricaoParcela(String descricaoBase, int numero, int total) {
        String sufixo = " (" + numero + "/" + total + ")";
        int maxBaseLength = 150 - sufixo.length();
        String baseAjustada = descricaoBase.length() > maxBaseLength
            ? descricaoBase.substring(0, maxBaseLength)
            : descricaoBase;
        return baseAjustada + sufixo;
    }

    private CompraParceladaResponse toResponse(CompraParcelada cp, List<TransacaoResponse> parcelas) {
        return new CompraParceladaResponse(
            cp.getId(),
            cp.getCartaoCredito().getId(),
            cp.getCartaoCredito().getNomeCartao(),
            cp.getCategoria().getId(),
            cp.getCategoria().getNome(),
            cp.getCategoria().getCorHex(),
            cp.getDescricao(),
            cp.getValorTotal(),
            cp.getTotalParcelas(),
            cp.getDataCompra(),
            cp.getCriadoEm(),
            parcelas
        );
    }
}
