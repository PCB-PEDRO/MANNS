package com.manns.api.service;

import com.manns.api.model.Categoria;
import com.manns.api.model.Usuario;
import com.manns.api.repository.CategoriaRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    public List<Categoria> criarCategoriasPadrao(Usuario usuario) {
        List<Categoria> padrao = List.of(
            criar(usuario, "Alimentação", "DESPESA", "#00E5FF"),
            criar(usuario, "Transporte", "DESPESA", "#F59E0B"),
            criar(usuario, "Estudos", "DESPESA", "#9D4EDD"),
            criar(usuario, "Moradia", "DESPESA", "#10E59B"),
            criar(usuario, "Bolsa / Estágio", "RECEITA", "#4DE8B3")
        );
        return categoriaRepository.saveAll(padrao);
    }

    private Categoria criar(Usuario usuario, String nome, String tipo, String corHex) {
        Categoria categoria = new Categoria();
        categoria.setUsuario(usuario);
        categoria.setNome(nome);
        categoria.setTipo(tipo);
        categoria.setCorHex(corHex);
        return categoria;
    }
}
