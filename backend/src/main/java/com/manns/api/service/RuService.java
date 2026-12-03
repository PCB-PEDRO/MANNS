package com.manns.api.service;

import com.manns.api.dto.CarteirinhaRuResponse;
import com.manns.api.dto.ConsumoRuRequest;
import com.manns.api.dto.ConsumoRuResponse;
import com.manns.api.dto.CriarCarteirinhaRuRequest;
import com.manns.api.dto.RecargaRuResponse;
import com.manns.api.dto.RuResumoResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.CarteirinhaRu;
import com.manns.api.model.ConsumoRu;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.RecargaRu;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CarteirinhaRuRepository;
import com.manns.api.repository.ConsumoRuRepository;
import com.manns.api.repository.RecargaRuRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RuService {

    private final CarteirinhaRuRepository carteirinhaRuRepository;
    private final ConsumoRuRepository consumoRuRepository;
    private final RecargaRuRepository recargaRuRepository;
    private final UsuarioService usuarioService;

    public RuService(
        CarteirinhaRuRepository carteirinhaRuRepository,
        ConsumoRuRepository consumoRuRepository,
        RecargaRuRepository recargaRuRepository,
        UsuarioService usuarioService
    ) {
        this.carteirinhaRuRepository = carteirinhaRuRepository;
        this.consumoRuRepository = consumoRuRepository;
        this.recargaRuRepository = recargaRuRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public RuResumoResponse buscarResumo(UUID usuarioId) {
        CarteirinhaRu carteirinha = buscarEntidadeDoUsuario(usuarioId);
        List<ConsumoRuResponse> consumos = consumoRuRepository
            .findTop20ByCarteirinhaIdOrderByDataConsumoDesc(carteirinha.getId())
            .stream()
            .map(c -> toConsumoResponse(c, carteirinha.getSaldoAtual()))
            .toList();

        List<RecargaRuResponse> recargas = recargaRuRepository
            .findRecentesByCarteirinhaId(carteirinha.getId(), PageRequest.of(0, 20))
            .stream()
            .map(r -> toRecargaResponse(r, carteirinha.getSaldoAtual()))
            .toList();

        return new RuResumoResponse(toCarteirinhaResponse(carteirinha), consumos, recargas);
    }

    @Transactional
    public CarteirinhaRuResponse criarCarteirinha(UUID usuarioId, CriarCarteirinhaRuRequest request) {
        if (carteirinhaRuRepository.existsByUsuarioId(usuarioId)) {
            throw new BusinessRuleException("O usuário já possui uma carteirinha do RU cadastrada.");
        }

        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        CarteirinhaRu carteirinha = new CarteirinhaRu();
        carteirinha.setUsuario(usuario);
        carteirinha.setMatriculaRu(request.matriculaRu().trim());
        carteirinha.setSaldoAtual(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        carteirinha.setAtualizadoEm(OffsetDateTime.now());

        return toCarteirinhaResponse(carteirinhaRuRepository.save(carteirinha));
    }

    public CarteirinhaRu buscarEntidadeDoUsuario(UUID usuarioId) {
        return carteirinhaRuRepository.findFirstByUsuarioIdOrderByAtualizadoEmDesc(usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Carteirinha do RU não encontrada para este usuário."));
    }

    public RecargaRuResponse creditarERegistrarRecarga(
        CarteirinhaRu carteirinha,
        ContaBancaria contaOrigem,
        BigDecimal valor
    ) {
        BigDecimal valorNormalizado = valor.setScale(2, RoundingMode.HALF_UP);
        carteirinha.setSaldoAtual(carteirinha.getSaldoAtual().add(valorNormalizado).setScale(2, RoundingMode.HALF_UP));
        carteirinha.setAtualizadoEm(OffsetDateTime.now());
        carteirinha = carteirinhaRuRepository.save(carteirinha);

        RecargaRu recarga = new RecargaRu();
        recarga.setCarteirinha(carteirinha);
        recarga.setContaOrigem(contaOrigem);
        recarga.setValor(valorNormalizado);
        recarga = recargaRuRepository.save(recarga);

        return toRecargaResponse(recarga, carteirinha.getSaldoAtual());
    }

    @Transactional
    public ConsumoRuResponse registrarConsumo(UUID usuarioId, ConsumoRuRequest request) {
        CarteirinhaRu carteirinha = buscarEntidadeDoUsuario(usuarioId);
        BigDecimal valor = request.valor().setScale(2, RoundingMode.HALF_UP);

        if (carteirinha.getSaldoAtual().compareTo(valor) < 0) {
            throw new BusinessRuleException("Saldo insuficiente na carteirinha do RU.");
        }

        carteirinha.setSaldoAtual(carteirinha.getSaldoAtual().subtract(valor).setScale(2, RoundingMode.HALF_UP));
        carteirinha.setAtualizadoEm(OffsetDateTime.now());
        carteirinha = carteirinhaRuRepository.save(carteirinha);

        ConsumoRu consumo = new ConsumoRu();
        consumo.setCarteirinha(carteirinha);
        consumo.setTipoItem(request.tipoItem().trim());
        consumo.setValor(valor);
        consumo = consumoRuRepository.save(consumo);

        return toConsumoResponse(consumo, carteirinha.getSaldoAtual());
    }

    private CarteirinhaRuResponse toCarteirinhaResponse(CarteirinhaRu carteirinha) {
        return new CarteirinhaRuResponse(
            carteirinha.getId(),
            carteirinha.getSaldoAtual(),
            carteirinha.getMatriculaRu(),
            carteirinha.getAtualizadoEm()
        );
    }

    private RecargaRuResponse toRecargaResponse(RecargaRu r, BigDecimal saldoAtual) {
        return new RecargaRuResponse(
            r.getId(),
            r.getCarteirinha().getId(),
            r.getContaOrigem().getId(),
            r.getContaOrigem().getNomeBanco(),
            r.getValor(),
            r.getDataRecarga() != null ? r.getDataRecarga() : OffsetDateTime.now(),
            saldoAtual
        );
    }

    private ConsumoRuResponse toConsumoResponse(ConsumoRu c, BigDecimal saldoAtual) {
        return new ConsumoRuResponse(
            c.getId(),
            c.getCarteirinha().getId(),
            c.getTipoItem(),
            c.getValor(),
            c.getDataConsumo() != null ? c.getDataConsumo() : OffsetDateTime.now(),
            saldoAtual
        );
    }
}
