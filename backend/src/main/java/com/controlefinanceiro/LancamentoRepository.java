package com.controlefinanceiro;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class LancamentoRepository {
    private static final Path ARQUIVO = Path.of("dados", "lancamentos.csv");

    public LancamentoRepository() {
        try {
            Files.createDirectories(ARQUIVO.getParent());
            if (Files.notExists(ARQUIVO)) {
                Files.createFile(ARQUIVO);
            }
        } catch (IOException e) {
            throw new RuntimeException("Não foi possível preparar o arquivo de dados.", e);
        }
    }

    public List<Lancamento> listar() {
        List<Lancamento> resultado = new ArrayList<>();
        try {
            for (String linha : Files.readAllLines(ARQUIVO, StandardCharsets.UTF_8)) {
                if (linha.isBlank()) continue;
                String[] partes = linha.split(";", 6);
                if (partes.length < 5) continue;

                String categoria = partes.length == 6 && !partes[5].isBlank() ? partes[5] : "Outros";
                resultado.add(new Lancamento(
                        Long.parseLong(partes[0]),
                        partes[1],
                        new BigDecimal(partes[2]),
                        Tipo.valueOf(partes[3]),
                        LocalDate.parse(partes[4]),
                        categoria
                ));
            }
            return resultado;
        } catch (IOException | RuntimeException e) {
            throw new RuntimeException("Erro ao ler os lançamentos.", e);
        }
    }

    public void salvar(Lancamento lancamento) {
        String linha = lancamento.getId() + ";"
                + limparCampo(lancamento.getDescricao()) + ";"
                + lancamento.getValor().toPlainString() + ";"
                + lancamento.getTipo() + ";"
                + lancamento.getData() + ";"
                + limparCampo(lancamento.getCategoria());

        try {
            Files.writeString(ARQUIVO, linha + System.lineSeparator(),
                    StandardCharsets.UTF_8, java.nio.file.StandardOpenOption.APPEND);
        } catch (IOException e) {
            throw new RuntimeException("Erro ao salvar o lançamento.", e);
        }
    }

    public boolean excluir(long id) {
        List<Lancamento> todos = listar();
        boolean removido = todos.removeIf(item -> item.getId() == id);
        if (!removido) return false;

        List<String> linhas = new ArrayList<>();
        for (Lancamento item : todos) {
            linhas.add(item.getId() + ";" + limparCampo(item.getDescricao())
                    + ";" + item.getValor().toPlainString()
                    + ";" + item.getTipo() + ";" + item.getData()
                    + ";" + limparCampo(item.getCategoria()));
        }

        try {
            Files.write(ARQUIVO, linhas, StandardCharsets.UTF_8);
            return true;
        } catch (IOException e) {
            throw new RuntimeException("Erro ao atualizar os dados.", e);
        }
    }

    public long proximoId() {
        return listar().stream().mapToLong(Lancamento::getId).max().orElse(0) + 1;
    }

    private String limparCampo(String valor) {
        return valor.replace(";", ",").replace("\n", " ").replace("\r", " ");
    }
}
