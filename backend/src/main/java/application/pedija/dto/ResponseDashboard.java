package application.pedija.dto;

import java.math.BigDecimal;
import java.util.List;

public record ResponseDashboard(
    BigDecimal faturamento,
    long totalPedidos,
    BigDecimal ticketMedio,
    long pedidosPendentes,
    long pedidosAguardandoEnvio,
    List<ResponseProduct> produtosEstoqueBaixo,
    List<ResponseSalesByProduct> topProdutos
) {}
