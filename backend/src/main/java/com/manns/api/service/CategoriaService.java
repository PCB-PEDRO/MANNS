package com.manns.api.service;

import com.manns.api.dto.CategoriaRequest;
import com.manns.api.dto.CategoriaResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.Categoria;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CategoriaRepository;
import com.manns.api.repository.CompraParceladaRepository;
import com.manns.api.repository.OrcamentoRepository;
import com.manns.api.repository.TransacaoFixaRepository;
import com.manns.api.repository.TransacaoRepository;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoriaService {

    private static final Set<String> TIPOS_PERMITIDOS = Set.of("RECEITA", "DESPESA");

    private final CategoriaRepository categoriaRepository;
    private final UsuarioService usuarioService;
    private final TransacaoRepository transacaoRepository;
    private final CompraParceladaRepository compraParceladaRepository;
    private final TransacaoFixaRepository transacaoFixaRepository;
    private final OrcamentoRepository orcamentoRepository;

    public CategoriaService(
            CategoriaRepository categoriaRepository,
            UsuarioService usuarioService,
            TransacaoRepository transacaoRepository,
            CompraParceladaRepository compraParceladaRepository,
            TransacaoFixaRepository transacaoFixaRepository,
            OrcamentoRepository orcamentoRepository) {
        this.categoriaRepository = categoriaRepository;
        this.usuarioService = usuarioService;
        this.transacaoRepository = transacaoRepository;
        this.compraParceladaRepository = compraParceladaRepository;
        this.transacaoFixaRepository = transacaoFixaRepository;
        this.orcamentoRepository = orcamentoRepository;
    }

    public List<Categoria> criarCategoriasPadrao(Usuario usuario) {
        List<Categoria> padrao = List.of(
                criarEntidade(usuario, "Alimentação", "DESPESA", "#00E5FF"),
                criarEntidade(usuario, "Transporte", "DESPESA", "#F59E0B"),
                criarEntidade(usuario, "Estudos", "DESPESA", "#9D4EDD"),
                criarEntidade(usuario, "Moradia", "DESPESA", "#10E59B"),
                criarEntidade(usuario, "Bolsa / Estágio", "RECEITA", "#4DE8B3"));
        return categoriaRepository.saveAll(padrao);
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar(UUID usuarioId, String tipo) {
        List<Categoria> categorias;
        if (tipo != null && !tipo.isBlank()) {
            String tipoNormalizado = validarTipo(tipo);
            categorias = categoriaRepository.findAllDisponiveisByUsuarioIdAndTipo(usuarioId, tipoNormalizado);
        } else {
            categorias = categoriaRepository.findAllDisponiveisByUsuarioId(usuarioId);
        }
        return categorias.stream().map(this::toResponse).toList();
    }

    @Transactional
    public CategoriaResponse criar(UUID usuarioId, CategoriaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        String tipoNormalizado = validarTipo(request.tipo());
        Categoria categoria = criarEntidade(
                usuario,
                request.nome().trim(),
                tipoNormalizado,
                normalizarCor(request.corHex()));
        return toResponse(categoriaRepository.save(categoria));
    }

    @Transactional
    public CategoriaResponse atualizar(UUID usuarioId, UUID categoriaId, CategoriaRequest request) {
        Categoria categoria = categoriaRepository.findByIdAndUsuarioId(categoriaId, usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada para este usuário."));

        categoria.setNome(request.nome().trim());
        categoria.setTipo(validarTipo(request.tipo()));
        categoria.setCorHex(normalizarCor(request.corHex()));

        return toResponse(categoriaRepository.save(categoria));
    }

    @Transactional
    public void excluir(UUID usuarioId, UUID categoriaId) {
        Categoria categoria = categoriaRepository.findByIdAndUsuarioId(categoriaId, usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada para este usuário."));

        if (transacaoRepository.existsByCategoriaId(categoriaId)
                || compraParceladaRepository.existsByCategoriaId(categoriaId)
                || transacaoFixaRepository.existsByCategoriaId(categoriaId)
                || orcamentoRepository.existsByCategoriaId(categoriaId)) {
            throw new BusinessRuleException(
                    "Não é possível excluir a categoria pois ela está vinculada a transações, parcelamentos, fixas ou orçamentos.");
        }

        categoriaRepository.delete(categoria);
    }

    public Categoria buscarDisponivelParaUsuario(UUID categoriaId, UUID usuarioId) {
        return categoriaRepository.findByIdDisponivelParaUsuario(categoriaId, usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));
    }

    public String validarTipo(String tipo) {
        String normalizado = tipo.trim().toUpperCase();
        if (!TIPOS_PERMITIDOS.contains(normalizado)) {
            throw new BusinessRuleException("Tipo de categoria inválido. Valores permitidos: RECEITA ou DESPESA.");
        }
        return normalizado;
    }

    private String normalizarCor(String corHex) {
        if (corHex == null || corHex.trim().isEmpty()) {
            return "#4DE8B3";
        }
        return corHex.trim();
    }

    private Categoria criarEntidade(Usuario usuario, String nome, String tipo, String corHex) {
        Categoria categoria = new Categoria();
        categoria.setUsuario(usuario);
        categoria.setNome(nome);
        categoria.setTipo(tipo);
        categoria.setCorHex(corHex);
        return categoria;
    }

    public CategoriaResponse toResponse(Categoria categoria) {
        return new CategoriaResponse(
                categoria.getId(),
                categoria.getNome(),
                categoria.getTipo(),
                categoria.getCorHex(),
                categoria.getUsuario() == null);
    }
}
