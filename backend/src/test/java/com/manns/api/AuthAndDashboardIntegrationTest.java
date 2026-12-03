package com.manns.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.manns.api.dto.AuthResponse;
import com.manns.api.dto.DashboardResponse;
import com.manns.api.dto.LoginRequest;
import com.manns.api.dto.RegisterRequest;
import com.manns.api.dto.UpdateUsuarioRequest;
import com.manns.api.dto.UsuarioResponse;
import com.manns.api.exception.ApiErrorResponse;
import com.manns.api.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndDashboardIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Test
    void shouldAllowPublicHealthEndpointAndRejectUnauthenticatedDashboard() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.service").value("manns-api"));

        MvcResult unauthResult = mockMvc.perform(get("/api/dashboard"))
            .andExpect(status().isUnauthorized())
            .andReturn();

        ApiErrorResponse error = objectMapper.readValue(
            unauthResult.getResponse().getContentAsString(),
            ApiErrorResponse.class
        );
        assertEquals(401, error.status());
        assertEquals("Unauthorized", error.error());
        assertNotNull(error.timestamp());
    }

    @Test
    void shouldLoginSeedUserAndAccessProfileAndDashboardWithSeedData() throws Exception {
        LoginRequest invalidLogin = new LoginRequest("pedro@ufal.br", "senha_errada");
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidLogin)))
            .andExpect(status().isUnauthorized());

        LoginRequest validLogin = new LoginRequest("pedro@ufal.br", "123456");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validLogin)))
            .andExpect(status().isOk())
            .andReturn();

        String loginJson = loginResult.getResponse().getContentAsString();
        assertFalse(loginJson.contains("senhaHash"));
        assertFalse(loginJson.contains("senha_hash"));

        AuthResponse authResponse = objectMapper.readValue(loginJson, AuthResponse.class);
        assertNotNull(authResponse.token());
        assertFalse(authResponse.token().isBlank());
        assertEquals("pedro@ufal.br", authResponse.usuario().email());

        String bearer = "Bearer " + authResponse.token();

        MvcResult meResult = mockMvc.perform(get("/api/usuarios/me")
                .header("Authorization", bearer))
            .andExpect(status().isOk())
            .andReturn();

        String meJson = meResult.getResponse().getContentAsString();
        assertFalse(meJson.contains("senhaHash"));
        UsuarioResponse meResponse = objectMapper.readValue(meJson, UsuarioResponse.class);
        assertEquals("pedro@ufal.br", meResponse.email());

        MvcResult dashboardResult = mockMvc.perform(get("/api/dashboard")
                .param("mes", "11")
                .param("ano", "2026")
                .header("Authorization", bearer))
            .andExpect(status().isOk())
            .andReturn();

        String dashboardJson = dashboardResult.getResponse().getContentAsString();
        assertFalse(dashboardJson.contains("ultimosDigitos"));
        assertFalse(dashboardJson.contains("ultimos_digitos"));

        DashboardResponse dashboard = objectMapper.readValue(dashboardJson, DashboardResponse.class);
        assertEquals(11, dashboard.mes());
        assertEquals(2026, dashboard.ano());
        assertEquals(0, new BigDecimal("4650.50").compareTo(dashboard.saldoTotalContas()));
        assertEquals(0, new BigDecimal("27.00").compareTo(dashboard.saldoRu()));
        assertTrue(dashboard.contas().size() >= 2);
        assertEquals(0, new BigDecimal("200.00").compareTo(dashboard.faturasAbertasTotal()));
        assertFalse(dashboard.faturasAbertas().isEmpty());
        assertFalse(dashboard.orcamentosResumo().isEmpty());
        assertTrue(dashboard.bibliotecaResumo().livrosAtrasados() >= 1);
        assertEquals(0, new BigDecimal("4.00").compareTo(dashboard.bibliotecaResumo().totalMultasPendentes()));
        assertFalse(dashboard.ultimasTransacoes().isEmpty());

        mockMvc.perform(get("/api/dashboard")
                .header("Authorization", bearer))
            .andExpect(status().isOk());
    }

    @Test
    void shouldRegisterUserUpdateThemeAndCleanUpTestUser() throws Exception {
        String uniqueEmail = "teste." + UUID.randomUUID() + "@ufal.br";
        RegisterRequest registerRequest = new RegisterRequest(
            "Estudante Teste",
            uniqueEmail,
            "senha123",
            "UFAL",
            "Sistemas de Informação",
            "3º Semestre",
            "20260001"
        );

        UUID createdUserId = null;
        try {
            MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andReturn();

            String registerJson = registerResult.getResponse().getContentAsString();
            assertFalse(registerJson.contains("senhaHash"));
            AuthResponse authResponse = objectMapper.readValue(registerJson, AuthResponse.class);
            createdUserId = authResponse.usuario().id();
            assertEquals("DARK", authResponse.usuario().tema());

            String bearer = "Bearer " + authResponse.token();

            UpdateUsuarioRequest updateToLight = new UpdateUsuarioRequest(
                "Estudante Teste Atualizado",
                "UFAL",
                "Ciência da Computação",
                "4º Semestre",
                "20260001",
                "LIGHT"
            );

            MvcResult updateResult = mockMvc.perform(put("/api/usuarios/me")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(updateToLight)))
                .andExpect(status().isOk())
                .andReturn();

            UsuarioResponse updatedUser = objectMapper.readValue(
                updateResult.getResponse().getContentAsString(),
                UsuarioResponse.class
            );
            assertEquals("Estudante Teste Atualizado", updatedUser.nome());
            assertEquals("LIGHT", updatedUser.tema());

            UpdateUsuarioRequest invalidTheme = new UpdateUsuarioRequest(
                "Estudante Teste",
                "UFAL",
                "Ciência da Computação",
                "4º Semestre",
                "20260001",
                "NEON"
            );

            mockMvc.perform(put("/api/usuarios/me")
                    .header("Authorization", bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(invalidTheme)))
                .andExpect(status().is(422));
        } finally {
            if (createdUserId != null) {
                usuarioRepository.deleteById(createdUserId);
            }
        }
    }
}
