package com.manns.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.manns.api.dto.AporteMetaRequest;
import com.manns.api.dto.AtivoBolsaRequest;
import com.manns.api.dto.AtivoBolsaResponse;
import com.manns.api.dto.AuthResponse;
import com.manns.api.dto.CarteiraInvestimentosResponse;
import com.manns.api.dto.CategoriaResponse;
import com.manns.api.dto.ConsumoRuRequest;
import com.manns.api.dto.ConsumoRuResponse;
import com.manns.api.dto.ContaRequest;
import com.manns.api.dto.ContaResponse;
import com.manns.api.dto.LivroBibliotecaRequest;
import com.manns.api.dto.LivroBibliotecaResponse;
import com.manns.api.dto.LoginRequest;
import com.manns.api.dto.MetaFinanceiraRequest;
import com.manns.api.dto.MetaFinanceiraResponse;
import com.manns.api.dto.MultaBibliotecaRequest;
import com.manns.api.dto.MultaBibliotecaResponse;
import com.manns.api.dto.OrcamentoRequest;
import com.manns.api.dto.OrcamentoResponse;
import com.manns.api.dto.PagarMultaRequest;
import com.manns.api.dto.RecargaRuRequest;
import com.manns.api.dto.RecargaRuResponse;
import com.manns.api.dto.RuResumoResponse;
import com.manns.api.repository.AtivoBolsaRepository;
import com.manns.api.repository.CarteirinhaRuRepository;
import com.manns.api.repository.ConsumoRuRepository;
import com.manns.api.repository.ContaBancariaRepository;
import com.manns.api.repository.LivroBibliotecaRepository;
import com.manns.api.repository.MetaFinanceiraRepository;
import com.manns.api.repository.MultaBibliotecaRepository;
import com.manns.api.repository.OrcamentoRepository;
import com.manns.api.repository.RecargaRuRepository;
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
class PlanejamentoEUniversidadeIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @Autowired
    private OrcamentoRepository orcamentoRepository;

    @Autowired
    private MetaFinanceiraRepository metaFinanceiraRepository;

    @Autowired
    private AtivoBolsaRepository ativoBolsaRepository;

    @Autowired
    private CarteirinhaRuRepository carteirinhaRuRepository;

    @Autowired
    private ConsumoRuRepository consumoRuRepository;

    @Autowired
    private RecargaRuRepository recargaRuRepository;

    @Autowired
    private LivroBibliotecaRepository livroBibliotecaRepository;

    @Autowired
    private MultaBibliotecaRepository multaBibliotecaRepository;

    @Autowired
    private ContaBancariaRepository contaBancariaRepository;

    @Test
    void shouldExecutePlanningInvestmentsRuAndLibraryFlowsCleanly() throws Exception {
        AuthResponse auth = autenticarSeed();
        String bearer = "Bearer " + auth.token();
        UUID usuarioId = auth.usuario().id();

        BigDecimal saldoRuOriginal = carteirinhaRuRepository
            .findFirstByUsuarioIdOrderByAtualizadoEmDesc(usuarioId)
            .orElseThrow()
            .getSaldoAtual();

        UUID orcamentoId = null;
        UUID metaId = null;
        UUID ativoId = null;
        UUID contaTesteId = null;
        UUID recargaId = null;
        UUID consumoId = null;
        UUID livroId = null;
        UUID multaId = null;

        try {
            // 1. Orçamentos (competência futura 01/2027) e bloqueio de duplicidade (422)
            MvcResult catResult = mockMvc.perform(get("/api/categorias")
                    .param("tipo", "DESPESA")
                    .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();
            List<CategoriaResponse> categorias = objectMapper.readValue(
                catResult.getResponse().getContentAsString(),
                new TypeReference<List<CategoriaResponse>>() {}
            );
            UUID catDespesaId = categorias.getFirst().id();

            OrcamentoRequest orcRequest = new OrcamentoRequest(
                catDespesaId,
                1,
                2027,
                new BigDecimal("500.00")
            );
            MvcResult orcResult = mockMvc.perform(post("/api/orcamentos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(orcRequest)))
                .andExpect(status().isCreated())
                .andReturn();
            OrcamentoResponse orcCriado = objectMapper.readValue(
                orcResult.getResponse().getContentAsString(),
                OrcamentoResponse.class
            );
            orcamentoId = orcCriado.id();
            assertEquals(0, new BigDecimal("500.00").compareTo(orcCriado.limiteMensal()));

            mockMvc.perform(post("/api/orcamentos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(orcRequest)))
                .andExpect(status().is(422));

            // 2. Metas Financeiras + Aporte
            MetaFinanceiraRequest metaRequest = new MetaFinanceiraRequest(
                "Notebook Teste Bloco 4",
                new BigDecimal("1000.00"),
                new BigDecimal("200.00"),
                new BigDecimal("102.00"),
                LocalDate.of(2027, 12, 31),
                "#D6B2FF"
            );
            MvcResult metaResult = mockMvc.perform(post("/api/metas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(metaRequest)))
                .andExpect(status().isCreated())
                .andReturn();
            MetaFinanceiraResponse metaCriada = objectMapper.readValue(
                metaResult.getResponse().getContentAsString(),
                MetaFinanceiraResponse.class
            );
            metaId = metaCriada.id();

            AporteMetaRequest aporteReq = new AporteMetaRequest(new BigDecimal("300.00"), null);
            MvcResult aporteResult = mockMvc.perform(patch("/api/metas/" + metaId + "/aporte")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(aporteReq)))
                .andExpect(status().isOk())
                .andReturn();
            MetaFinanceiraResponse metaAposAporte = objectMapper.readValue(
                aporteResult.getResponse().getContentAsString(),
                MetaFinanceiraResponse.class
            );
            assertEquals(0, new BigDecimal("500.00").compareTo(metaAposAporte.valorAtual()));
            assertEquals(0, new BigDecimal("50.00").compareTo(metaAposAporte.percentualConcluido()));

            // 3. Investimentos (totalizadores do seed + criação/duplicidade/remoção)
            MvcResult invResult = mockMvc.perform(get("/api/investimentos")
                    .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();
            CarteiraInvestimentosResponse carteira = objectMapper.readValue(
                invResult.getResponse().getContentAsString(),
                CarteiraInvestimentosResponse.class
            );
            assertEquals(0, new BigDecimal("997.50").compareTo(carteira.totalInvestido()));
            assertEquals(0, new BigDecimal("1049.00").compareTo(carteira.patrimonioAtual()));
            assertEquals(0, new BigDecimal("51.50").compareTo(carteira.lucroPrejuizoTotal()));
            assertEquals(0, new BigDecimal("5.26").compareTo(carteira.proventoMensalTotal()));

            AtivoBolsaRequest ativoReq = new AtivoBolsaRequest(
                "taee11",
                "Taesa Unit",
                "ACAO",
                10,
                new BigDecimal("34.00"),
                new BigDecimal("35.00"),
                new BigDecimal("0.3000")
            );
            MvcResult ativoCreatedResult = mockMvc.perform(post("/api/investimentos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(ativoReq)))
                .andExpect(status().isCreated())
                .andReturn();
            AtivoBolsaResponse ativoCriado = objectMapper.readValue(
                ativoCreatedResult.getResponse().getContentAsString(),
                AtivoBolsaResponse.class
            );
            ativoId = ativoCriado.id();
            assertEquals("TAEE11", ativoCriado.ticker());

            mockMvc.perform(post("/api/investimentos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(ativoReq)))
                .andExpect(status().is(422));

            mockMvc.perform(delete("/api/investimentos/" + ativoId)
                    .header("Authorization", bearer))
                .andExpect(status().isNoContent());
            ativoId = null;

            // 4. Conta temporária com saldo 50.00 para fluxos do RU e Biblioteca
            ContaRequest contaReq = new ContaRequest(
                "Conta Teste Bloco 4",
                new BigDecimal("50.00"),
                "CORRENTE",
                "#00E5FF"
            );
            MvcResult contaResult = mockMvc.perform(post("/api/contas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(contaReq)))
                .andExpect(status().isCreated())
                .andReturn();
            contaTesteId = objectMapper.readValue(
                contaResult.getResponse().getContentAsString(),
                ContaResponse.class
            ).id();

            // 5. RU: recarga 20.00 -> conta 30.00, carteirinha +20.00 -> consumo 20.00 -> bloqueio 9999.00
            RecargaRuRequest recargaReq = new RecargaRuRequest(contaTesteId, new BigDecimal("20.00"));
            MvcResult recargaResult = mockMvc.perform(post("/api/ru/recargas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(recargaReq)))
                .andExpect(status().isCreated())
                .andReturn();
            RecargaRuResponse recargaResp = objectMapper.readValue(
                recargaResult.getResponse().getContentAsString(),
                RecargaRuResponse.class
            );
            recargaId = recargaResp.id();
            assertEquals(0, saldoRuOriginal.add(new BigDecimal("20.00")).compareTo(recargaResp.saldoCarteirinhaAtual()));
            assertEquals(0, new BigDecimal("30.00").compareTo(buscarConta(bearer, contaTesteId).saldoDisponivel()));

            ConsumoRuRequest consumoReq = new ConsumoRuRequest("TORTA", new BigDecimal("20.00"));
            MvcResult consumoResult = mockMvc.perform(post("/api/ru/consumos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(consumoReq)))
                .andExpect(status().isCreated())
                .andReturn();
            ConsumoRuResponse consumoResp = objectMapper.readValue(
                consumoResult.getResponse().getContentAsString(),
                ConsumoRuResponse.class
            );
            consumoId = consumoResp.id();
            assertEquals(0, saldoRuOriginal.compareTo(consumoResp.saldoCarteirinhaAtual()));

            ConsumoRuRequest consumoInvalido = new ConsumoRuRequest("REFEICAO_COMPLETA", new BigDecimal("9999.00"));
            mockMvc.perform(post("/api/ru/consumos")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(consumoInvalido)))
                .andExpect(status().is(422));

            MvcResult ruResumoResult = mockMvc.perform(get("/api/ru")
                    .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();
            RuResumoResponse ruResumo = objectMapper.readValue(
                ruResumoResult.getResponse().getContentAsString(),
                RuResumoResponse.class
            );
            assertEquals(0, saldoRuOriginal.compareTo(ruResumo.carteirinha().saldoAtual()));

            // 6. Biblioteca: criar livro -> devolver -> criar multa 10.00 -> pagar (conta 20.00) -> 422 se pagar novamente
            LivroBibliotecaRequest livroReq = new LivroBibliotecaRequest(
                "Clean Code",
                "Robert C. Martin",
                "ES-9901",
                LocalDate.now(),
                LocalDate.now().plusDays(7),
                "EMPRESTADO"
            );
            MvcResult livroResult = mockMvc.perform(post("/api/biblioteca/livros")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(livroReq)))
                .andExpect(status().isCreated())
                .andReturn();
            livroId = objectMapper.readValue(
                livroResult.getResponse().getContentAsString(),
                LivroBibliotecaResponse.class
            ).id();

            MvcResult devolverResult = mockMvc.perform(patch("/api/biblioteca/livros/" + livroId + "/devolver")
                    .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();
            assertEquals("DEVOLVIDO", objectMapper.readValue(
                devolverResult.getResponse().getContentAsString(),
                LivroBibliotecaResponse.class
            ).status());

            MultaBibliotecaRequest multaReq = new MultaBibliotecaRequest(
                livroId,
                new BigDecimal("10.00"),
                "Multa teste Bloco 4"
            );
            MvcResult multaResult = mockMvc.perform(post("/api/biblioteca/multas")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(multaReq)))
                .andExpect(status().isCreated())
                .andReturn();
            multaId = objectMapper.readValue(
                multaResult.getResponse().getContentAsString(),
                MultaBibliotecaResponse.class
            ).id();

            PagarMultaRequest pagarMultaReq = new PagarMultaRequest(contaTesteId);
            MvcResult pagarMultaResult = mockMvc.perform(post("/api/biblioteca/multas/" + multaId + "/pagar")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(pagarMultaReq)))
                .andExpect(status().isOk())
                .andReturn();
            MultaBibliotecaResponse multaPaga = objectMapper.readValue(
                pagarMultaResult.getResponse().getContentAsString(),
                MultaBibliotecaResponse.class
            );
            assertEquals("PAGA", multaPaga.status());
            assertNotNull(multaPaga.dataPagamento());
            assertEquals(0, new BigDecimal("20.00").compareTo(buscarConta(bearer, contaTesteId).saldoDisponivel()));

            mockMvc.perform(post("/api/biblioteca/multas/" + multaId + "/pagar")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(pagarMultaReq)))
                .andExpect(status().is(422));
        } finally {
            UUID finalOrcamentoId = orcamentoId;
            UUID finalMetaId = metaId;
            UUID finalAtivoId = ativoId;
            UUID finalConsumoId = consumoId;
            UUID finalRecargaId = recargaId;
            UUID finalMultaId = multaId;
            UUID finalLivroId = livroId;
            UUID finalContaTesteId = contaTesteId;

            transactionTemplate.executeWithoutResult(status -> {
                if (finalConsumoId != null) {
                    consumoRuRepository.deleteById(finalConsumoId);
                }
                if (finalRecargaId != null) {
                    recargaRuRepository.deleteById(finalRecargaId);
                }
                if (finalMultaId != null) {
                    multaBibliotecaRepository.deleteById(finalMultaId);
                }
                if (finalLivroId != null) {
                    livroBibliotecaRepository.deleteById(finalLivroId);
                }
                if (finalOrcamentoId != null) {
                    orcamentoRepository.deleteById(finalOrcamentoId);
                }
                if (finalMetaId != null) {
                    metaFinanceiraRepository.deleteById(finalMetaId);
                }
                if (finalAtivoId != null) {
                    ativoBolsaRepository.deleteById(finalAtivoId);
                }
                if (finalContaTesteId != null) {
                    contaBancariaRepository.deleteById(finalContaTesteId);
                }
                carteirinhaRuRepository.findFirstByUsuarioIdOrderByAtualizadoEmDesc(usuarioId)
                    .ifPresent(carteirinha -> {
                        carteirinha.setSaldoAtual(saldoRuOriginal);
                        carteirinhaRuRepository.save(carteirinha);
                    });
            });
        }
    }

    private AuthResponse autenticarSeed() throws Exception {
        LoginRequest loginRequest = new LoginRequest("pedro@ufal.br", "123456");
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), AuthResponse.class);
    }

    private ContaResponse buscarConta(String bearer, UUID contaId) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/contas/" + contaId)
                .header("Authorization", bearer))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), ContaResponse.class);
    }
}
