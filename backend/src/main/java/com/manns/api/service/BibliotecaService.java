package com.manns.api.service;

import com.manns.api.dto.LivroBibliotecaRequest;
import com.manns.api.dto.LivroBibliotecaResponse;
import com.manns.api.dto.MultaBibliotecaRequest;
import com.manns.api.dto.MultaBibliotecaResponse;
import com.manns.api.exception.BusinessRuleException;
import com.manns.api.exception.ResourceNotFoundException;
import com.manns.api.model.ContaBancaria;
import com.manns.api.model.LivroBiblioteca;
import com.manns.api.model.MultaBiblioteca;
import com.manns.api.model.Usuario;
import com.manns.api.repository.LivroBibliotecaRepository;
import com.manns.api.repository.MultaBibliotecaRepository;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BibliotecaService {

    private static final Set<String> STATUS_LIVRO = Set.of("EMPRESTADO", "DEVOLVIDO", "ATRASADO");
    private static final Set<String> STATUS_MULTA = Set.of("PENDENTE", "PAGA");

    private final LivroBibliotecaRepository livroBibliotecaRepository;
    private final MultaBibliotecaRepository multaBibliotecaRepository;
    private final UsuarioService usuarioService;

    public BibliotecaService(
        LivroBibliotecaRepository livroBibliotecaRepository,
        MultaBibliotecaRepository multaBibliotecaRepository,
        UsuarioService usuarioService
    ) {
        this.livroBibliotecaRepository = livroBibliotecaRepository;
        this.multaBibliotecaRepository = multaBibliotecaRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<LivroBibliotecaResponse> listarLivros(UUID usuarioId, String status) {
        List<LivroBiblioteca> livros;
        if (status != null && !status.isBlank()) {
            String statusNormalizado = validarStatusLivro(status);
            livros = livroBibliotecaRepository.findByUsuarioIdAndStatusOrderByDataDevolucaoAsc(usuarioId, statusNormalizado);
        } else {
            livros = livroBibliotecaRepository.findByUsuarioIdOrderByDataDevolucaoAsc(usuarioId);
        }
        return livros.stream().map(this::toLivroResponse).toList();
    }

    @Transactional
    public LivroBibliotecaResponse criarLivro(UUID usuarioId, LivroBibliotecaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        LocalDate dataEmprestimo = request.dataEmprestimo() != null ? request.dataEmprestimo() : LocalDate.now();
        validarDatasLivro(dataEmprestimo, request.dataDevolucao());
        String status = (request.status() != null && !request.status().isBlank())
            ? validarStatusLivro(request.status())
            : "EMPRESTADO";

        LivroBiblioteca livro = new LivroBiblioteca();
        livro.setUsuario(usuario);
        livro.setTitulo(request.titulo().trim());
        livro.setAutor(request.autor().trim());
        livro.setCodigoExemplar(request.codigoExemplar().trim());
        livro.setDataEmprestimo(dataEmprestimo);
        livro.setDataDevolucao(request.dataDevolucao());
        livro.setStatus(status);

        return toLivroResponse(livroBibliotecaRepository.save(livro));
    }

    @Transactional
    public LivroBibliotecaResponse atualizarLivro(UUID usuarioId, UUID livroId, LivroBibliotecaRequest request) {
        LivroBiblioteca livro = buscarLivroDoUsuario(usuarioId, livroId);
        LocalDate dataEmprestimo = request.dataEmprestimo() != null ? request.dataEmprestimo() : livro.getDataEmprestimo();
        validarDatasLivro(dataEmprestimo, request.dataDevolucao());
        String status = (request.status() != null && !request.status().isBlank())
            ? validarStatusLivro(request.status())
            : livro.getStatus();

        livro.setTitulo(request.titulo().trim());
        livro.setAutor(request.autor().trim());
        livro.setCodigoExemplar(request.codigoExemplar().trim());
        livro.setDataEmprestimo(dataEmprestimo);
        livro.setDataDevolucao(request.dataDevolucao());
        livro.setStatus(status);

        return toLivroResponse(livroBibliotecaRepository.save(livro));
    }

    @Transactional
    public LivroBibliotecaResponse devolverLivro(UUID usuarioId, UUID livroId) {
        LivroBiblioteca livro = buscarLivroDoUsuario(usuarioId, livroId);
        livro.setStatus("DEVOLVIDO");
        return toLivroResponse(livroBibliotecaRepository.save(livro));
    }

    @Transactional
    public void excluirLivro(UUID usuarioId, UUID livroId) {
        LivroBiblioteca livro = buscarLivroDoUsuario(usuarioId, livroId);
        List<MultaBiblioteca> multasVinculadas = multaBibliotecaRepository.findByLivroId(livroId);
        if (!multasVinculadas.isEmpty()) {
            multasVinculadas.forEach(m -> m.setLivro(null));
            multaBibliotecaRepository.saveAll(multasVinculadas);
        }
        livroBibliotecaRepository.delete(livro);
    }

    @Transactional(readOnly = true)
    public List<MultaBibliotecaResponse> listarMultas(UUID usuarioId, String status) {
        List<MultaBiblioteca> multas;
        if (status != null && !status.isBlank()) {
            String statusNormalizado = validarStatusMulta(status);
            multas = multaBibliotecaRepository.findByUsuarioIdAndStatusWithRelations(usuarioId, statusNormalizado);
        } else {
            multas = multaBibliotecaRepository.findByUsuarioIdWithRelations(usuarioId);
        }
        return multas.stream().map(this::toMultaResponse).toList();
    }

    @Transactional
    public MultaBibliotecaResponse criarMulta(UUID usuarioId, MultaBibliotecaRequest request) {
        Usuario usuario = usuarioService.buscarPorId(usuarioId);
        LivroBiblioteca livro = request.livroId() != null
            ? buscarLivroDoUsuario(usuarioId, request.livroId())
            : null;

        MultaBiblioteca multa = new MultaBiblioteca();
        multa.setUsuario(usuario);
        multa.setLivro(livro);
        multa.setValor(request.valor().setScale(2, RoundingMode.HALF_UP));
        multa.setJustificativa(request.justificativa().trim());
        multa.setStatus("PENDENTE");

        return toMultaResponse(multaBibliotecaRepository.save(multa));
    }

    @Transactional
    public void excluirMulta(UUID usuarioId, UUID multaId) {
        MultaBiblioteca multa = multaBibliotecaRepository.findByIdAndUsuarioIdWithRelations(multaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Multa não encontrada."));
        if ("PAGA".equals(multa.getStatus())) {
            throw new BusinessRuleException("Não é possível excluir uma multa já paga.");
        }
        multaBibliotecaRepository.delete(multa);
    }

    public MultaBiblioteca buscarMultaPendenteDoUsuario(UUID usuarioId, UUID multaId) {
        MultaBiblioteca multa = multaBibliotecaRepository.findByIdAndUsuarioIdWithRelations(multaId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Multa não encontrada."));
        if ("PAGA".equals(multa.getStatus())) {
            throw new BusinessRuleException("Esta multa já foi paga.");
        }
        return multa;
    }

    public MultaBibliotecaResponse finalizarPagamentoMulta(MultaBiblioteca multa, ContaBancaria contaPagamento) {
        multa.setContaPagamento(contaPagamento);
        multa.setStatus("PAGA");
        multa.setDataPagamento(OffsetDateTime.now());
        return toMultaResponse(multaBibliotecaRepository.save(multa));
    }

    private LivroBiblioteca buscarLivroDoUsuario(UUID usuarioId, UUID livroId) {
        return livroBibliotecaRepository.findByIdAndUsuarioId(livroId, usuarioId)
            .orElseThrow(() -> new ResourceNotFoundException("Livro não encontrado na biblioteca do usuário."));
    }

    private void validarDatasLivro(LocalDate dataEmprestimo, LocalDate dataDevolucao) {
        if (dataDevolucao.isBefore(dataEmprestimo)) {
            throw new BusinessRuleException("A data de devolução deve ser maior ou igual à data de empréstimo.");
        }
    }

    private String validarStatusLivro(String status) {
        String normalizado = status.trim().toUpperCase();
        if (!STATUS_LIVRO.contains(normalizado)) {
            throw new BusinessRuleException("Status de livro inválido. Valores permitidos: EMPRESTADO, DEVOLVIDO ou ATRASADO.");
        }
        return normalizado;
    }

    private String validarStatusMulta(String status) {
        String normalizado = status.trim().toUpperCase();
        if (!STATUS_MULTA.contains(normalizado)) {
            throw new BusinessRuleException("Status de multa inválido. Valores permitidos: PENDENTE ou PAGA.");
        }
        return normalizado;
    }

    private LivroBibliotecaResponse toLivroResponse(LivroBiblioteca livro) {
        return new LivroBibliotecaResponse(
            livro.getId(),
            livro.getTitulo(),
            livro.getAutor(),
            livro.getCodigoExemplar(),
            livro.getDataEmprestimo(),
            livro.getDataDevolucao(),
            livro.getStatus()
        );
    }

    private MultaBibliotecaResponse toMultaResponse(MultaBiblioteca multa) {
        return new MultaBibliotecaResponse(
            multa.getId(),
            multa.getLivro() != null ? multa.getLivro().getId() : null,
            multa.getLivro() != null ? multa.getLivro().getTitulo() : null,
            multa.getContaPagamento() != null ? multa.getContaPagamento().getId() : null,
            multa.getContaPagamento() != null ? multa.getContaPagamento().getNomeBanco() : null,
            multa.getValor(),
            multa.getJustificativa(),
            multa.getStatus(),
            multa.getDataPagamento()
        );
    }
}
