package com.manns.api.facade;

import com.manns.api.dto.CarteirinhaRuResponse;
import com.manns.api.dto.ConsumoRuRequest;
import com.manns.api.dto.ConsumoRuResponse;
import com.manns.api.dto.CriarCarteirinhaRuRequest;
import com.manns.api.dto.LivroBibliotecaRequest;
import com.manns.api.dto.LivroBibliotecaResponse;
import com.manns.api.dto.MultaBibliotecaRequest;
import com.manns.api.dto.MultaBibliotecaResponse;
import com.manns.api.dto.PagarMultaRequest;
import com.manns.api.dto.RecargaRuRequest;
import com.manns.api.dto.RecargaRuResponse;
import com.manns.api.dto.RuResumoResponse;
import com.manns.api.model.CarteirinhaRu;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.MultaBiblioteca;
import com.manns.api.service.BibliotecaService;
import com.manns.api.service.ContaBancariaService;
import com.manns.api.service.RuService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class UniversidadeFacade {

    private final RuService ruService;
    private final BibliotecaService bibliotecaService;
    private final ContaBancariaService contaBancariaService;

    public UniversidadeFacade(
        RuService ruService,
        BibliotecaService bibliotecaService,
        ContaBancariaService contaBancariaService
    ) {
        this.ruService = ruService;
        this.bibliotecaService = bibliotecaService;
        this.contaBancariaService = contaBancariaService;
    }

    public RuResumoResponse buscarResumoRu(UUID usuarioId) {
        return ruService.buscarResumo(usuarioId);
    }

    @Transactional
    public CarteirinhaRuResponse criarCarteirinhaRu(UUID usuarioId, CriarCarteirinhaRuRequest request) {
        return ruService.criarCarteirinha(usuarioId, request);
    }

    @Transactional
    public RecargaRuResponse recarregarRu(UUID usuarioId, RecargaRuRequest request) {
        CarteirinhaRu carteirinha = ruService.buscarEntidadeDoUsuario(usuarioId);
        ContaBancaria contaOrigem = contaBancariaService.debitarSaldo(
            usuarioId, request.contaOrigemId(), request.valor()
        );
        return ruService.creditarERegistrarRecarga(carteirinha, contaOrigem, request.valor());
    }

    @Transactional
    public ConsumoRuResponse registrarConsumoRu(UUID usuarioId, ConsumoRuRequest request) {
        return ruService.registrarConsumo(usuarioId, request);
    }

    public List<LivroBibliotecaResponse> listarLivros(UUID usuarioId, String status) {
        return bibliotecaService.listarLivros(usuarioId, status);
    }

    @Transactional
    public LivroBibliotecaResponse criarLivro(UUID usuarioId, LivroBibliotecaRequest request) {
        return bibliotecaService.criarLivro(usuarioId, request);
    }

    @Transactional
    public LivroBibliotecaResponse atualizarLivro(UUID usuarioId, UUID id, LivroBibliotecaRequest request) {
        return bibliotecaService.atualizarLivro(usuarioId, id, request);
    }

    @Transactional
    public LivroBibliotecaResponse devolverLivro(UUID usuarioId, UUID id) {
        return bibliotecaService.devolverLivro(usuarioId, id);
    }

    @Transactional
    public void excluirLivro(UUID usuarioId, UUID id) {
        bibliotecaService.excluirLivro(usuarioId, id);
    }

    public List<MultaBibliotecaResponse> listarMultas(UUID usuarioId, String status) {
        return bibliotecaService.listarMultas(usuarioId, status);
    }

    @Transactional
    public MultaBibliotecaResponse criarMulta(UUID usuarioId, MultaBibliotecaRequest request) {
        return bibliotecaService.criarMulta(usuarioId, request);
    }

    @Transactional
    public MultaBibliotecaResponse pagarMulta(UUID usuarioId, UUID multaId, PagarMultaRequest request) {
        MultaBiblioteca multa = bibliotecaService.buscarMultaPendenteDoUsuario(usuarioId, multaId);
        ContaBancaria contaPagamento = contaBancariaService.debitarSaldo(
            usuarioId, request.contaPagamentoId(), multa.getValor()
        );
        return bibliotecaService.finalizarPagamentoMulta(multa, contaPagamento);
    }

    @Transactional
    public void excluirMulta(UUID usuarioId, UUID multaId) {
        bibliotecaService.excluirMulta(usuarioId, multaId);
    }
}
