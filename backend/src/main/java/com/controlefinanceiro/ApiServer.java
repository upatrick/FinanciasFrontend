package com.controlefinanceiro;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

public class ApiServer {
    private static final FinanceiroService service = new FinanceiroService();

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8080), 0);
        server.createContext("/api", ApiServer::handle);
        server.start();
        System.out.println("Serviço Java disponível em http://127.0.0.1:8080");
    }

    private static void handle(HttpExchange exchange) throws IOException {
        try {
            String path = exchange.getRequestURI().getPath();
            String method = exchange.getRequestMethod();

            if ("GET".equals(method) && "/api/transactions".equals(path)) {
                send(exchange, 200, transactionsJSON());
            } else if ("GET".equals(method) && "/api/summary".equals(path)) {
                send(exchange, 200, summaryJSON());
            } else if ("POST".equals(method) && "/api/transactions".equals(path)) {
                createTransaction(exchange);
            } else if ("DELETE".equals(method) && path.startsWith("/api/transactions/")) {
                deleteTransaction(exchange, path.substring("/api/transactions/".length()));
            } else {
                send(exchange, 404, errorJSON("Endpoint não encontrado."));
            }
        } catch (IllegalArgumentException e) {
            send(exchange, 400, errorJSON(e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            send(exchange, 500, errorJSON("Erro interno ao processar a solicitação."));
        } finally {
            exchange.close();
        }
    }

    private static void createTransaction(HttpExchange exchange) throws IOException {
        Map<String, String> form = readForm(exchange);
        String description = required(form, "description");
        BigDecimal amount = new BigDecimal(required(form, "amount"));
        Tipo type = Tipo.valueOf(required(form, "type"));
        LocalDate date = LocalDate.parse(required(form, "date"));
        String category = required(form, "category");

        Lancamento transaction = service.adicionar(description, amount, type, date, category);
        send(exchange, 201, "{\"transaction\":" + transactionJSON(transaction)
                + ",\"summary\":" + summaryJSON() + "}");
    }

    private static void deleteTransaction(HttpExchange exchange, String idText) throws IOException {
        long id = Long.parseLong(idText);
        if (!service.excluir(id)) {
            send(exchange, 404, errorJSON("Lançamento não encontrado."));
            return;
        }
        send(exchange, 200, "{\"summary\":" + summaryJSON() + "}");
    }

    private static Map<String, String> readForm(HttpExchange exchange) throws IOException {
        byte[] body = exchange.getRequestBody().readNBytes(16_385);
        if (body.length > 16_384) {
            throw new IllegalArgumentException("Os dados enviados são muito grandes.");
        }

        Map<String, String> form = new HashMap<>();
        String content = new String(body, StandardCharsets.UTF_8);
        for (String part : content.split("&")) {
            if (part.isEmpty()) continue;
            String[] pair = part.split("=", 2);
            String key = URLDecoder.decode(pair[0], StandardCharsets.UTF_8);
            String value = pair.length == 2 ? URLDecoder.decode(pair[1], StandardCharsets.UTF_8) : "";
            form.put(key, value);
        }
        return form;
    }

    private static String required(Map<String, String> form, String key) {
        String value = form.get(key);
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Campo obrigatório: " + key + ".");
        }
        return value;
    }

    private static String transactionsJSON() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Lancamento transaction : service.listar()) {
            if (!first) json.append(',');
            json.append(transactionJSON(transaction));
            first = false;
        }
        return json.append(']').toString();
    }

    private static String transactionJSON(Lancamento transaction) {
        return "{\"id\":" + transaction.getId()
                + ",\"description\":" + quote(transaction.getDescricao())
                + ",\"amount\":" + transaction.getValor().toPlainString()
                + ",\"type\":" + quote(transaction.getTipo().name())
                + ",\"date\":" + quote(transaction.getData().toString())
                + ",\"category\":" + quote(transaction.getCategoria()) + "}";
    }

    private static String summaryJSON() {
        return "{\"income\":" + service.totalPorTipo(Tipo.RECEITA).toPlainString()
                + ",\"expenses\":" + service.totalPorTipo(Tipo.DESPESA).toPlainString()
                + ",\"balance\":" + service.calcularSaldo().toPlainString() + "}";
    }

    private static String errorJSON(String message) {
        return "{\"error\":" + quote(message == null ? "Solicitação inválida." : message) + "}";
    }

    private static String quote(String value) {
        StringBuilder json = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            switch (character) {
                case '"' -> json.append("\\\"");
                case '\\' -> json.append("\\\\");
                case '\b' -> json.append("\\b");
                case '\f' -> json.append("\\f");
                case '\n' -> json.append("\\n");
                case '\r' -> json.append("\\r");
                case '\t' -> json.append("\\t");
                default -> {
                    if (character < 0x20) {
                        json.append(String.format("\\u%04x", (int) character));
                    } else {
                        json.append(character);
                    }
                }
            }
        }
        return json.append('"').toString();
    }

    private static void send(HttpExchange exchange, int status, String body) throws IOException {
        byte[] response = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, response.length);
        exchange.getResponseBody().write(response);
    }
}
