package com.manns.api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "multas_biblioteca")
public class MultaBiblioteca {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "livro_id")
    private LivroBiblioteca livro;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conta_pagamento_id")
    private ContaBancaria contaPagamento;

    @Column(name = "valor", nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(name = "justificativa", nullable = false, length = 150)
    private String justificativa;

    @Column(name = "status", nullable = false, length = 15)
    private String status = "PENDENTE";

    @Column(name = "data_pagamento")
    private OffsetDateTime dataPagamento;

    public MultaBiblioteca() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public LivroBiblioteca getLivro() {
        return livro;
    }

    public void setLivro(LivroBiblioteca livro) {
        this.livro = livro;
    }

    public ContaBancaria getContaPagamento() {
        return contaPagamento;
    }

    public void setContaPagamento(ContaBancaria contaPagamento) {
        this.contaPagamento = contaPagamento;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public OffsetDateTime getDataPagamento() {
        return dataPagamento;
    }

    public void setDataPagamento(OffsetDateTime dataPagamento) {
        this.dataPagamento = dataPagamento;
    }
}
