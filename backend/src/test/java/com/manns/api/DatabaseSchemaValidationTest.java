package com.manns.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.manns.api.controller.HealthController;
import com.manns.api.repository.AtivoBolsaRepository;
import com.manns.api.repository.CartaoCreditoRepository;
import com.manns.api.repository.CarteirinhaRuRepository;
import com.manns.api.repository.CategoriaRepository;
import com.manns.api.repository.CompraParceladaRepository;
import com.manns.api.repository.ConsumoRuRepository;
import com.manns.api.repository.ContaBancariaRepository;
import com.manns.api.repository.FaturaRepository;
import com.manns.api.repository.LivroBibliotecaRepository;
import com.manns.api.repository.MetaFinanceiraRepository;
import com.manns.api.repository.MultaBibliotecaRepository;
import com.manns.api.repository.OrcamentoRepository;
import com.manns.api.repository.RecargaRuRepository;
import com.manns.api.repository.TransacaoFixaRepository;
import com.manns.api.repository.TransacaoRepository;
import com.manns.api.repository.UsuarioRepository;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

@SpringBootTest
class DatabaseSchemaValidationTest {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private ContaBancariaRepository contaBancariaRepository;

    @Autowired
    private CartaoCreditoRepository cartaoCreditoRepository;

    @Autowired
    private FaturaRepository faturaRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private CompraParceladaRepository compraParceladaRepository;

    @Autowired
    private TransacaoRepository transacaoRepository;

    @Autowired
    private TransacaoFixaRepository transacaoFixaRepository;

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
    private HealthController healthController;

    @Test
    void shouldValidateSchemaAndReadSeedDataFromAllRepositories() {
        assertTrue(usuarioRepository.existsByEmail("pedro@ufal.br"));
        assertTrue(usuarioRepository.findByEmail("pedro@ufal.br").isPresent());

        assertTrue(usuarioRepository.count() >= 1);
        assertTrue(contaBancariaRepository.count() >= 2);
        assertTrue(cartaoCreditoRepository.count() >= 1);
        assertTrue(faturaRepository.count() >= 2);
        assertTrue(categoriaRepository.count() >= 5);
        assertTrue(compraParceladaRepository.count() >= 1);
        assertTrue(transacaoRepository.count() >= 4);
        assertTrue(transacaoFixaRepository.count() >= 2);
        assertTrue(orcamentoRepository.count() >= 1);
        assertTrue(metaFinanceiraRepository.count() >= 1);
        assertTrue(ativoBolsaRepository.count() >= 2);
        assertTrue(carteirinhaRuRepository.count() >= 1);
        assertTrue(consumoRuRepository.count() >= 1);
        assertTrue(recargaRuRepository.count() >= 1);
        assertTrue(livroBibliotecaRepository.count() >= 1);
        assertTrue(multaBibliotecaRepository.count() >= 1);
    }

    @Test
    void shouldReturnUpOnHealthEndpoint() {
        ResponseEntity<Map<String, String>> response = healthController.health();
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("UP", response.getBody().get("status"));
        assertEquals("manns-api", response.getBody().get("service"));
    }
}
