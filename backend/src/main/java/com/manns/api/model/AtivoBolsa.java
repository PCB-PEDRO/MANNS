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
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(
    name = "ativos_bolsa",
    uniqueConstraints = @UniqueConstraint(columnNames = {"usuario_id", "ticker"})
)
public class AtivoBolsa {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(name = "ticker", nullable = false, length = 12)
    private String ticker;

    @Column(name = "nome_ativo", nullable = false, length = 100)
    private String nomeAtivo;

    @Column(name = "tipo", nullable = false, length = 10)
    private String tipo;

    @Column(name = "quantidade_cotas", nullable = false)
    private Integer quantidadeCotas;

    @Column(name = "preco_medio_cota", nullable = false, precision = 12, scale = 2)
    private BigDecimal precoMedioCota;

    @Column(name = "cotacao_atual", nullable = false, precision = 12, scale = 2)
    private BigDecimal cotacaoAtual;

    @Column(name = "provento_mensal_cota", nullable = false, precision = 12, scale = 4)
    private BigDecimal proventoMensalCota = BigDecimal.ZERO;

    public AtivoBolsa() {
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

    public String getTicker() {
        return ticker;
    }

    public void setTicker(String ticker) {
        this.ticker = ticker;
    }

    public String getNomeAtivo() {
        return nomeAtivo;
    }

    public void setNomeAtivo(String nomeAtivo) {
        this.nomeAtivo = nomeAtivo;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public Integer getQuantidadeCotas() {
        return quantidadeCotas;
    }

    public void setQuantidadeCotas(Integer quantidadeCotas) {
        this.quantidadeCotas = quantidadeCotas;
    }

    public BigDecimal getPrecoMedioCota() {
        return precoMedioCota;
    }

    public void setPrecoMedioCota(BigDecimal precoMedioCota) {
        this.precoMedioCota = precoMedioCota;
    }

    public BigDecimal getCotacaoAtual() {
        return cotacaoAtual;
    }

    public void setCotacaoAtual(BigDecimal cotacaoAtual) {
        this.cotacaoAtual = cotacaoAtual;
    }

    public BigDecimal getProventoMensalCota() {
        return proventoMensalCota;
    }

    public void setProventoMensalCota(BigDecimal proventoMensalCota) {
        this.proventoMensalCota = proventoMensalCota;
    }
}
