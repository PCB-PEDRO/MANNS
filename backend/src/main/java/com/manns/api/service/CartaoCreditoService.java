package com.manns.api.service;

import com.manns.api.dto.CartaoCreditoRequest;
import com.manns.api.dto.CartaoCreditoResponse;
import com.manns.api.dto.ContaResumoDto;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CartaoCreditoRepository;
import com.manns.api.repository.CompraParceladaRepository;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.TransacaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartaoCreditoService {

    private final CartaoCreditoRepository cartaoCreditoRepository;
    private final UsuarioService usuarioService;
    private final ContaBancariaService contaBancariaService;
    private final FaturaRepository faturaRepository;
    private final TransacaoRepository transacaoRepository;
    private final CompraParceladaRepository compraParceladaRepository;

    public CartaoCreditoService(
        CartaoCreditoRepository cartaoCreditoRepository,
        UsuarioService usuarioService,
        ContaBancariaService contaBancariaService,
        FaturaRepository faturaRepository,
        TransacaoRepository transacaoRepository,
        CompraParceladaRepository compraParceladaRepository
    ) {
        this.cartaoCreditoRepository = cartaoCreditoRepository;
        this.usuarioService = usuarioService;
        this.contaBancariaService = contaBancariaService;
        this.faturaRepository = faturaRepository;
        this.transacaoRepository = transacaoRepository;
        this.compraParceladaRepository = compraParceladaRepository;
    }

    @Transactional(readOnly = true)
    public List<CartaoCreditoResponse> listar(UUID usuarioId) {
        return cartaoCreditoRepository.findByUsuarioIdWithContaDebito(usuarioId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CartaoCreditoResponse buscarPorId(UUID usuarioId, UUID cartaoId) {
        CartaoCredito cartao = cartaoCreditoRepository.findByIdAndUsuarioIdWithContaDebito(cartaoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Cartão de crédito não encontrado."));
        return toResponse(cartao);
    }

    @Transactional
    public CartaoCreditoResponse criar(UUID usuarioId, CartaoCreditoRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        ContaBancaria contaDebito = request.contaDebitoId() != null
            ? contaBancariaService.buscarEntidadeDoUsuario(usuarioId, request.contaDebitoId())
            : null;

        CartaoCredito cartao = new CartaoCredito();
        cartao.setUsuario(usuario);
        cartao.setContaDebito(contaDebito);
        cartao.setNomeCartao(request.nomeCartao().trim());
        cartao.setBandeira(request.bandeira().trim());
        cartao.setLimiteTotal(request.limiteTotal().setScale(2, RoundingMode.HALF_UP));
        cartao.setDiaFechamento(request.diaFechamento());
        cartao.setDiaVencimento(request.diaVencimento());
        cartao.setCorHex(normalizarCor(request.corHex()));

        return toResponse(cartaoCreditoRepository.save(cartao));
    }

    @Transactional
    public CartaoCreditoResponse atualizar(UUID usuarioId, UUID cartaoId, CartaoCreditoRequest request) {
        CartaoCredito cartao = buscarEntidadeDoUsuario(usuarioId, cartaoId);
        ContaBancaria contaDebito = request.contaDebitoId() != null
            ? contaBancariaService.buscarEntidadeDoUsuario(usuarioId, request.contaDebitoId())
            : null;

        cartao.setContaDebito(contaDebito);
        cartao.setNomeCartao(request.nomeCartao().trim());
        cartao.setBandeira(request.bandeira().trim());
        cartao.setLimiteTotal(request.limiteTotal().setScale(2, RoundingMode.HALF_UP));
        cartao.setDiaFechamento(request.diaFechamento());
        cartao.setDiaVencimento(request.diaVencimento());
        cartao.setCorHex(normalizarCor(request.corHex()));

        return toResponse(cartaoCreditoRepository.save(cartao));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID cartaoId) {
        CartaoCredito cartao = buscarEntidadeDoUsuario(usuarioId, cartaoId);
        if (faturaRepository.existsByCartaoCreditoId(cartaoId)
            || transacaoRepository.existsByCartaoCreditoId(cartaoId)
            || compraParceladaRepository.existsByCartaoCreditoId(cartaoId)) {
            throw new BusinessRuleException(
                "Não é possível excluir o cartão pois existem faturas, transações ou compras parceladas vinculadas."
            );
        }
        cartaoCreditoRepository.delete(cartao);
    }

    public CartaoCredito buscarEntidadeDoUsuario(UUID usuarioId, UUID cartaoId) {
        return cartaoCreditoRepository.findByIdAndUsuarioIdWithContaDebito(cartaoId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Cartão de crédito não encontrado."));
    }

    private String normalizarCor(String corHex) {
        if (corHex == null || corHex.trim().isEmpty()) {
            return "#820AD1";
        }
        return corHex.trim();
    }

    public CartaoCreditoResponse toResponse(CartaoCredito cartao) {
        BigDecimal limiteUtilizado = faturaRepository.sumValorUtilizadoByCartaoId(cartao.getId());
        if (limiteUtilizado == null) {
            limiteUtilizado = BigDecimal.ZERO;
        }
        limiteUtilizado = limiteUtilizado.setScale(2, RoundingMode.HALF_UP);
        BigDecimal limiteDisponivel = cartao.getLimiteTotal().subtract(limiteUtilizado).setScale(2, RoundingMode.HALF_UP);

        ContaResumoDto contaDebitoDto = null;
        if (cartao.getContaDebito() != null) {
            ContaBancaria conta = cartao.getContaDebito();
            contaDebitoDto = new ContaResumoDto(
                conta.getId(),
                conta.getNomeBanco(),
                conta.getSaldoDisponivel(),
                conta.getTipo(),
                conta.getCorHex()
            );
        }

        return new CartaoCreditoResponse(
            cartao.getId(),
            cartao.getNomeCartao(),
            cartao.getBandeira(),
            cartao.getLimiteTotal(),
            limiteUtilizado,
            limiteDisponivel,
            cartao.getDiaFechamento(),
            cartao.getDiaVencimento(),
            cartao.getCorHex(),
            contaDebitoDto
        );
    }
}
