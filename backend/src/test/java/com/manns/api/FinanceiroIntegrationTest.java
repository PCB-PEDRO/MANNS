package com.manns.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.manns.api.dto.AuthResponse;
import com.manns.api.dto.CartaoCreditoRequest;
import com.manns.api.dto.CartaoCreditoResponse;
import com.manns.api.dto.CategoriaResponse;
import com.manns.api.dto.CompraParceladaRequest;
import com.manns.api.dto.CompraParceladaResponse;
import com.manns.api.dto.ContaRequest;
import com.manns.api.dto.ContaResponse;
import com.manns.api.dto.FaturaDetalheResponse;
import com.manns.api.dto.LoginRequest;
import com.manns.api.dto.PagarFaturaRequest;
import com.manns.api.dto.TransacaoRequest;
import com.manns.api.dto.TransacaoResponse;
import com.manns.api.repository.CartaoCreditoRepository;
import com.manns.api.repository.CompraParceladaRepository;
import com.manns.api.repository.ContaBancariaRepository;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.TransacaoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class FinanceiroIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @Autowired
    private TransacaoRepository transacaoRepository;

    @Autowired
    private CompraParceladaRepository compraParceladaRepository;

    @Autowired
    private FaturaRepository faturaRepository;

    @Autowired
    private CartaoCreditoRepository cartaoCreditoRepository;

    @Autowired
    private ContaBancariaRepository contaBancariaRepository;

    @Test
    void shouldExecuteFullFinancialAndCardInstallmentFlowAndKeepSeedClean() throws Exception {
        String bearer = autenticarSeed();

        List<CategoriaResponse> categoriasDespesa = listarCategorias(bearer, "DESPESA");
        List<CategoriaResponse> categoriasReceita = listarCategorias(bearer, "RECEITA");
        assertFalse(categoriasDespesa.isEmpty());
        assertFalse(categoriasReceita.isEmpty());

        UUID catDespesaId = categoriasDespesa.getFirst().id();
        UUID catReceitaId = categoriasReceita.getFirst().id();

        UUID contaTesteId = null;
        UUID cartaoTesteId = null;

        try {
            // 1. Criar conta de teste com saldo 1000.00
            ContaRequest novaConta = new ContaRequest(
                "Conta Teste Bloco3",
                new BigDecimal("1000.00"),
                "CORRENTE",
                "#4DE8B3"
            );
            MvcResult contaResult = mockMvc.perform(post("/api/contas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(novaConta)))
                .andExpect(status().isCreated())
                .andReturn();

            String contaJson = contaResult.getResponse().getContentAsString();
            assertFalse(contaJson.contains("ultimosDigitos"));
            ContaResponse contaCriada = objectMapper.readValue(contaJson, ContaResponse.class);
            contaTesteId = contaCriada.id();
            assertEquals(0, new BigDecimal("1000.00").compareTo(contaCriada.saldoDisponivel()));

            // 2. Lançar receita PAGO de 250.00 -> saldo 1250.00
            TransacaoRequest receitaReq = new TransacaoRequest(
                contaTesteId,
                null,
                catReceitaId,
                "RECEITA",
                new BigDecimal("250.00"),
                "Freela Bloco 3",
                LocalDate.of(2026, 5, 10),
                "PAGO"
            );
            mockMvc.perform(post("/api/transacoes")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(receitaReq)))
                .andExpect(status().isCreated());

            ContaResponse contaAposReceita = buscarConta(bearer, contaTesteId);
            assertEquals(0, new BigDecimal("1250.00").compareTo(contaAposReceita.saldoDisponivel()));

            // 3. Lançar despesa PAGO de 100.00 -> saldo 1150.00
            TransacaoRequest despesaReq = new TransacaoRequest(
                contaTesteId,
                null,
                catDespesaId,
                "DESPESA",
                new BigDecimal("100.00"),
                "Compra teste estorno",
                LocalDate.of(2026, 5, 12),
                "PAGO"
            );
            MvcResult despesaResult = mockMvc.perform(post("/api/transacoes")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(despesaReq)))
                .andExpect(status().isCreated())
                .andReturn();
            TransacaoResponse despesaCriada = objectMapper.readValue(
                despesaResult.getResponse().getContentAsString(),
                TransacaoResponse.class
            );

            assertEquals(0, new BigDecimal("1150.00").compareTo(buscarConta(bearer, contaTesteId).saldoDisponivel()));

            // 4. Deletar despesa -> estorno retorna saldo a 1250.00
            mockMvc.perform(delete("/api/transacoes/" + despesaCriada.id())
                    .header("Authorization", bearer))
                .andExpect(status().isNoContent());

            assertEquals(0, new BigDecimal("1250.00").compareTo(buscarConta(bearer, contaTesteId).saldoDisponivel()));

            // 5. Criar cartão de teste (limite 2000.00, fechamento 10, vencimento 17)
            CartaoCreditoRequest cartaoReq = new CartaoCreditoRequest(
                contaTesteId,
                "Cartao Teste Bloco3",
                "Mastercard",
                new BigDecimal("2000.00"),
                10,
                17,
                "#9D4EDD"
            );
            MvcResult cartaoResult = mockMvc.perform(post("/api/cartoes")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(cartaoReq)))
                .andExpect(status().isCreated())
                .andReturn();

            String cartaoJson = cartaoResult.getResponse().getContentAsString();
            assertFalse(cartaoJson.contains("ultimosDigitos"));
            CartaoCreditoResponse cartaoCriado = objectMapper.readValue(cartaoJson, CartaoCreditoResponse.class);
            cartaoTesteId = cartaoCriado.id();

            // 6. Regra de origem exclusiva -> 422 quando contaId e cartaoCreditoId são enviados juntos
            TransacaoRequest origemDuplaReq = new TransacaoRequest(
                contaTesteId,
                cartaoTesteId,
                catDespesaId,
                "DESPESA",
                new BigDecimal("50.00"),
                "Origem invalida",
                LocalDate.of(2026, 5, 14),
                null
            );
            mockMvc.perform(post("/api/transacoes")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(origemDuplaReq)))
                .andExpect(status().is(422));

            // 7. Compra parcelada de 100.00 em 3x (33.34 + 33.33 + 33.33)
            CompraParceladaRequest parceladaReq = new CompraParceladaRequest(
                cartaoTesteId,
                catDespesaId,
                "Teclado Mecanico",
                new BigDecimal("100.00"),
                3,
                LocalDate.of(2026, 5, 15)
            );
            MvcResult parceladaResult = mockMvc.perform(post("/api/compras-parceladas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(parceladaReq)))
                .andExpect(status().isCreated())
                .andReturn();

            CompraParceladaResponse parceladaResp = objectMapper.readValue(
                parceladaResult.getResponse().getContentAsString(),
                CompraParceladaResponse.class
            );
            assertEquals(3, parceladaResp.parcelas().size());
            assertEquals(0, new BigDecimal("33.34").compareTo(parceladaResp.parcelas().get(0).valor()));
            assertEquals(0, new BigDecimal("33.33").compareTo(parceladaResp.parcelas().get(1).valor()));
            assertEquals(0, new BigDecimal("33.33").compareTo(parceladaResp.parcelas().get(2).valor()));

            BigDecimal somaParcelas = parceladaResp.parcelas().stream()
                .map(TransacaoResponse::valor)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            assertEquals(0, new BigDecimal("100.00").compareTo(somaParcelas));

            // Verificar limite utilizado e disponível no cartão
            MvcResult cartaoAtualizadoResult = mockMvc.perform(get("/api/cartoes/" + cartaoTesteId)
                    .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();
            CartaoCreditoResponse cartaoAtualizado = objectMapper.readValue(
                cartaoAtualizadoResult.getResponse().getContentAsString(),
                CartaoCreditoResponse.class
            );
            assertEquals(0, new BigDecimal("100.00").compareTo(cartaoAtualizado.limiteUtilizado()));
            assertEquals(0, new BigDecimal("1900.00").compareTo(cartaoAtualizado.limiteDisponivel()));

            // 8. Pagar a 1ª fatura (33.34) usando a conta de teste
            UUID primeiraFaturaId = parceladaResp.parcelas().get(0).faturaId();
            assertNotNull(primeiraFaturaId);

            PagarFaturaRequest pagarReq = new PagarFaturaRequest(contaTesteId);
            MvcResult pagarResult = mockMvc.perform(post("/api/faturas/" + primeiraFaturaId + "/pagar")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(pagarReq)))
                .andExpect(status().isOk())
                .andReturn();

            FaturaDetalheResponse faturaPaga = objectMapper.readValue(
                pagarResult.getResponse().getContentAsString(),
                FaturaDetalheResponse.class
            );
            assertEquals("PAGA", faturaPaga.status());
            assertEquals("PAGO", faturaPaga.transacoes().getFirst().status());
            assertEquals(0, new BigDecimal("1216.66").compareTo(buscarConta(bearer, contaTesteId).saldoDisponivel()));

            // 9. Tentar pagar a mesma fatura novamente -> 422
            mockMvc.perform(post("/api/faturas/" + primeiraFaturaId + "/pagar")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(pagarReq)))
                .andExpect(status().is(422));
        } finally {
            limparDadosTeste(contaTesteId, cartaoTesteId);
        }
    }

    private String autenticarSeed() throws Exception {
        LoginRequest loginRequest = new LoginRequest("pedro@ufal.br", "123456");
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
            .andExpect(status().isOk())
            .andReturn();
        AuthResponse auth = objectMapper.readValue(result.getResponse().getContentAsString(), AuthResponse.class);
        return "Bearer " + auth.token();
    }

    private List<CategoriaResponse> listarCategorias(String bearer, String tipo) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/categorias")
                .param("tipo", tipo)
                .header("Authorization", bearer))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readValue(
            result.getResponse().getContentAsString(),
            new TypeReference<List<CategoriaResponse>>() {}
        );
    }

    private ContaResponse buscarConta(String bearer, UUID contaId) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/contas/" + contaId)
                .header("Authorization", bearer))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), ContaResponse.class);
    }

    private void limparDadosTeste(UUID contaTesteId, UUID cartaoTesteId) {
        transactionTemplate.executeWithoutResult(status -> {
            if (cartaoTesteId != null) {
                transacaoRepository.deleteByCartaoCreditoId(cartaoTesteId);
                compraParceladaRepository.deleteByCartaoCreditoId(cartaoTesteId);
                faturaRepository.deleteByCartaoCreditoId(cartaoTesteId);
                cartaoCreditoRepository.deleteById(cartaoTesteId);
            }
            if (contaTesteId != null) {
                transacaoRepository.deleteByContaId(contaTesteId);
                contaBancariaRepository.deleteById(contaTesteId);
            }
        });
    }
}
