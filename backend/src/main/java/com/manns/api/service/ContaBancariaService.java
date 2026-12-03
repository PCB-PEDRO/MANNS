package com.manns.api.service;

import com.manns.api.dto.ContaRequest;
import com.manns.api.dto.ContaResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.CartaoCredito;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CartaoCreditoRepository;
import com.manns.api.repository.ContaBancariaRepository;
import com.manns.api.repository.MultaBibliotecaRepository;
import com.manns.api.repository.RecargaRuRepository;
import com.manns.api.repository.TransacaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContaBancariaService {

    private static final Set<String> TIPOS_PERMITIDOS = Set.of("CORRENTE", "POUPANCA", "UNIVERSITARIA");

    private final ContaBancariaRepository contaBancariaRepository;
    private final UsuarioService usuarioService;
    private final CartaoCreditoRepository cartaoCreditoRepository;
    private final TransacaoRepository transacaoRepository;
    private final RecargaRuRepository recargaRuRepository;
    private final MultaBibliotecaRepository multaBibliotecaRepository;

    public ContaBancariaService(
        ContaBancariaRepository contaBancariaRepository,
        UsuarioService usuarioService,
        CartaoCreditoRepository cartaoCreditoRepository,
        TransacaoRepository transacaoRepository,
        RecargaRuRepository recargaRuRepository,
        MultaBibliotecaRepository multaBibliotecaRepository
    ) {
        this.contaBancariaRepository = contaBancariaRepository;
        this.usuarioService = usuarioService;
        this.cartaoCreditoRepository = cartaoCreditoRepository;
        this.transacaoRepository = transacaoRepository;
        this.recargaRuRepository = recargaRuRepository;
        this.multaBibliotecaRepository = multaBibliotecaRepository;
    }

    @Transactional(readOnly = true)
    public List<ContaResponse> listar(UUID usuarioId) {
        return contaBancariaRepository.findByUsuarioIdOrderByNomeBancoAsc(usuarioId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public ContaResponse buscarPorId(UUID usuarioId, UUID contaId) {
        return toResponse(buscarEntidadeDoUsuario(usuarioId, contaId));
    }

    @Transactional
    public ContaResponse criar(UUID usuarioId, ContaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        String tipoNormalizado = validarTipo(request.tipo());
        BigDecimal saldoInicial = request.saldoDisponivel() != null
            ? request.saldoDisponivel().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        ContaBancaria conta = new ContaBancaria();
        conta.setUsuario(usuario);
        conta.setNomeBanco(request.nomeBanco().trim());
        conta.setSaldoDisponivel(saldoInicial);
        conta.setTipo(tipoNormalizado);
        conta.setCorHex(normalizarCor(request.corHex()));

        return toResponse(contaBancariaRepository.save(conta));
    }

    @Transactional
    public ContaResponse atualizar(UUID usuarioId, UUID contaId, ContaRequest request) {
        ContaBancaria conta = buscarEntidadeDoUsuario(usuarioId, contaId);
        String tipoNormalizado = validarTipo(request.tipo());

        conta.setNomeBanco(request.nomeBanco().trim());
        if (request.saldoDisponivel() != null) {
            conta.setSaldoDisponivel(request.saldoDisponivel().setScale(2, RoundingMode.HALF_UP));
        }
        conta.setTipo(tipoNormalizado);
        conta.setCorHex(normalizarCor(request.corHex()));

        return toResponse(contaBancariaRepository.save(conta));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID contaId) {
        ContaBancaria conta = buscarEntidadeDoUsuario(usuarioId, contaId);

        if (transacaoRepository.existsByContaId(contaId)
            || recargaRuRepository.existsByContaOrigemId(contaId)
            || multaBibliotecaRepository.existsByContaPagamentoId(contaId)) {
            throw new BusinessRuleException(
                "Não é possível excluir a conta bancária pois existem transações, recargas ou pagamentos vinculados."
            );
        }

        List<CartaoCredito> cartoesVinculados = cartaoCreditoRepository.findByContaDebitoId(contaId);
        if (!cartoesVinculados.isEmpty()) {
            cartoesVinculados.forEach(c -> c.setContaDebito(null));
            cartaoCreditoRepository.saveAll(cartoesVinculados);
        }

        contaBancariaRepository.delete(conta);
    }

    public ContaBancaria buscarEntidadeDoUsuario(UUID usuarioId, UUID contaId) {
        return contaBancariaRepository.findByIdAndUsuarioId(contaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Conta bancária não encontrada."));
    }

    public void aplicarMovimentacao(ContaBancaria conta, String tipoTransacao, BigDecimal valor) {
        BigDecimal novoSaldo = "RECEITA".equals(tipoTransacao)
            ? conta.getSaldoDisponivel().add(valor)
            : conta.getSaldoDisponivel().subtract(valor);
        conta.setSaldoDisponivel(novoSaldo.setScale(2, RoundingMode.HALF_UP));
        contaBancariaRepository.save(conta);
    }

    public void reverterMovimentacao(ContaBancaria conta, String tipoTransacao, BigDecimal valor) {
        BigDecimal novoSaldo = "RECEITA".equals(tipoTransacao)
            ? conta.getSaldoDisponivel().subtract(valor)
            : conta.getSaldoDisponivel().add(valor);
        conta.setSaldoDisponivel(novoSaldo.setScale(2, RoundingMode.HALF_UP));
        contaBancariaRepository.save(conta);
    }

    public ContaBancaria debitarSaldo(UUID usuarioId, UUID contaId, BigDecimal valor) {
        ContaBancaria conta = buscarEntidadeDoUsuario(usuarioId, contaId);
        if (conta.getSaldoDisponivel().compareTo(valor) < 0) {
            throw new BusinessRuleException("Saldo insuficiente na conta bancária selecionada.");
        }
        conta.setSaldoDisponivel(conta.getSaldoDisponivel().subtract(valor).setScale(2, RoundingMode.HALF_UP));
        return contaBancariaRepository.save(conta);
    }

    private String validarTipo(String tipo) {
        String normalizado = tipo.trim().toUpperCase();
        if (!TIPOS_PERMITIDOS.contains(normalizado)) {
            throw new BusinessRuleException(
                "Tipo de conta inválido. Valores permitidos: CORRENTE, POUPANCA ou UNIVERSITARIA."
            );
        }
        return normalizado;
    }

    private String normalizarCor(String corHex) {
        if (corHex == null || corHex.trim().isEmpty()) {
            return "#4DE8B3";
        }
        return corHex.trim();
    }

    public ContaResponse toResponse(ContaBancaria conta) {
        return new ContaResponse(
            conta.getId(),
            conta.getNomeBanco(),
            conta.getSaldoDisponivel(),
            conta.getTipo(),
            conta.getCorHex()
        );
    }
}
