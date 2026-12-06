package com.controlefinanceiro;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class FinanceiroService {
    private final LancamentoRepository repository = new LancamentoRepository();

    public Lancamento adicionar(String descricao, BigDecimal valor, Tipo tipo) {
        return adicionar(descricao, valor, tipo, LocalDate.now(), "Outros");
    }

    public Lancamento adicionar(String descricao, BigDecimal valor, Tipo tipo, LocalDate data, String categoria) {
        if (descricao == null || descricao.isBlank()) {
            throw new IllegalArgumentException("Descrição obrigatória.");
        }
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("O valor deve ser positivo.");
        }
        if (tipo == null || data == null || categoria == null || categoria.isBlank()) {
            throw new IllegalArgumentException("Tipo, data e categoria são obrigatórios.");
        }

        Lancamento lancamento = new Lancamento(
                repository.proximoId(), descricao.trim(), valor, tipo, data, categoria.trim()
        );
        repository.salvar(lancamento);
        return lancamento;
    }

    public List<Lancamento> listar() {
        return repository.listar();
    }

    public boolean excluir(long id) {
        return repository.excluir(id);
    }

    public BigDecimal totalPorTipo(Tipo tipo) {
        BigDecimal total = BigDecimal.ZERO;
        for (Lancamento item : repository.listar()) {
            if (item.getTipo() == tipo) {
                total = total.add(item.getValor());
            }
        }
        return total;
    }

    public BigDecimal calcularSaldo() {
        return totalPorTipo(Tipo.RECEITA).subtract(totalPorTipo(Tipo.DESPESA));
    }
}
