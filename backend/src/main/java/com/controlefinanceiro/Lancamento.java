package com.controlefinanceiro;

import java.math.BigDecimal;
import java.time.LocalDate;

public class Lancamento {
    private final long id;
    private final String descricao;
    private final BigDecimal valor;
    private final Tipo tipo;
    private final LocalDate data;
    private final String categoria;

    public Lancamento(long id, String descricao, BigDecimal valor, Tipo tipo, LocalDate data) {
        this(id, descricao, valor, tipo, data, "Outros");
    }

    public Lancamento(long id, String descricao, BigDecimal valor, Tipo tipo, LocalDate data, String categoria) {
        this.id = id;
        this.descricao = descricao;
        this.valor = valor;
        this.tipo = tipo;
        this.data = data;
        this.categoria = categoria;
    }

    public long getId() { return id; }
    public String getDescricao() { return descricao; }
    public BigDecimal getValor() { return valor; }
    public Tipo getTipo() { return tipo; }
    public LocalDate getData() { return data; }
    public String getCategoria() { return categoria; }
}
