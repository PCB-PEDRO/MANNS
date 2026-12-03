package com.manns.api.facade;

import com.manns.api.dto.CartaoCreditoRequest;
import com.manns.api.dto.CartaoCreditoResponse;
import com.manns.api.dto.CompraParceladaRequest;
import com.manns.api.dto.CompraParceladaResponse;
import com.manns.api.dto.FaturaDetalheResponse;
import com.manns.api.dto.FaturaResumoDto;
import com.manns.api.dto.PagarFaturaRequest;
import com.manns.api.service.CartaoCreditoService;
import com.manns.api.service.CompraParceladaService;
import com.manns.api.service.FaturaService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class CartaoFacade {

    private final CartaoCreditoService cartaoCreditoService;
    private final FaturaService faturaService;
    private final CompraParceladaService compraParceladaService;

    public CartaoFacade(
        CartaoCreditoService cartaoCreditoService,
        FaturaService faturaService,
        CompraParceladaService compraParceladaService
    ) {
        this.cartaoCreditoService = cartaoCreditoService;
        this.faturaService = faturaService;
        this.compraParceladaService = compraParceladaService;
    }

    public List<CartaoCreditoResponse> listarCartoes(UUID usuarioId) {
        return cartaoCreditoService.listar(usuarioId);
    }

    public CartaoCreditoResponse buscarCartao(UUID usuarioId, UUID cartaoId) {
        return cartaoCreditoService.buscarPorId(usuarioId, cartaoId);
    }

    @Transactional
    public CartaoCreditoResponse criarCartao(UUID usuarioId, CartaoCreditoRequest request) {
        return cartaoCreditoService.criar(usuarioId, request);
    }

    @Transactional
    public CartaoCreditoResponse atualizarCartao(UUID usuarioId, UUID cartaoId, CartaoCreditoRequest request) {
        return cartaoCreditoService.atualizar(usuarioId, cartaoId, request);
    }

    @Transactional
    public void excluirCartao(UUID usuarioId, UUID cartaoId) {
        cartaoCreditoService.excluir(usuarioId, cartaoId);
    }

    public List<FaturaResumoDto> listarFaturas(
        UUID usuarioId,
        UUID cartaoCreditoId,
        Integer mes,
        Integer ano,
        String status
    ) {
        return faturaService.listar(usuarioId, cartaoCreditoId, mes, ano, status);
    }

    public FaturaDetalheResponse buscarDetalhesFatura(UUID usuarioId, UUID faturaId) {
        return faturaService.buscarDetalhes(usuarioId, faturaId);
    }

    @Transactional
    public FaturaDetalheResponse pagarFatura(UUID usuarioId, UUID faturaId, PagarFaturaRequest request) {
        return faturaService.pagarFatura(usuarioId, faturaId, request);
    }

    public List<CompraParceladaResponse> listarComprasParceladas(UUID usuarioId) {
        return compraParceladaService.listar(usuarioId);
    }

    @Transactional
    public CompraParceladaResponse criarCompraParcelada(UUID usuarioId, CompraParceladaRequest request) {
        return compraParceladaService.criar(usuarioId, request);
    }
}
