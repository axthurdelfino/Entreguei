package application.pedija.services;

import application.pedija.dto.ResponseDashboard;
import application.pedija.dto.ResponseProduct;
import application.pedija.dto.ResponseSalesByProduct;
import application.pedija.entities.enums.OrderStatus;
import application.pedija.exceptions.BusinessException;
import application.pedija.mappers.ProductMapper;
import application.pedija.repositories.OrderRepository;
import application.pedija.repositories.ProductRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

  private static final LocalDateTime MIN_DATE = LocalDateTime.of(1, 1, 1, 0, 0);
  private static final LocalDateTime MAX_DATE =
      LocalDateTime.of(9999, 12, 31, 23, 59, 59, 999_999_999);
  private static final List<OrderStatus> PAID_STATUSES =
      List.of(OrderStatus.PAGO, OrderStatus.ENVIADO);
  private static final int DEFAULT_LOW_STOCK_THRESHOLD = 5;
  private static final int TOP_PRODUCTS_LIMIT = 5;

  private final OrderRepository orderRepository;
  private final ProductRepository productRepository;
  private final ProductMapper productMapper;

  public DashboardService(OrderRepository orderRepository,
                          ProductRepository productRepository,
                          ProductMapper productMapper) {
    this.orderRepository = orderRepository;
    this.productRepository = productRepository;
    this.productMapper = productMapper;
  }

  @Transactional(readOnly = true)
  public ResponseDashboard getDashboard(LocalDateTime inicio, LocalDateTime fim,
                                        Integer estoqueMinimo) {
    if (inicio != null && fim != null && inicio.isAfter(fim)) {
      throw new BusinessException("Período inválido");
    }

    int limiteEstoque =
        estoqueMinimo != null ? estoqueMinimo : DEFAULT_LOW_STOCK_THRESHOLD;
    if (limiteEstoque < 0) {
      throw new BusinessException("Estoque mínimo inválido");
    }

    LocalDateTime from = inicio != null ? inicio : MIN_DATE;
    LocalDateTime to = fim != null ? fim : MAX_DATE;

    BigDecimal revenue =
        orderRepository.sumRevenueByPeriod(PAID_STATUSES, from, to);
    BigDecimal faturamento = revenue != null
                                 ? revenue.setScale(2, RoundingMode.HALF_UP)
                                 : BigDecimal.ZERO.setScale(2);

    long totalPedidos = orderRepository.countByPeriod(from, to);
    long pedidosPagos =
        orderRepository.countByStatusesAndPeriod(PAID_STATUSES, from, to);
    BigDecimal ticketMedio =
        pedidosPagos > 0 ? faturamento.divide(BigDecimal.valueOf(pedidosPagos),
                                              2, RoundingMode.HALF_UP)
                         : BigDecimal.ZERO.setScale(2);

    long pedidosPendentes =
        orderRepository.countByStatusAndPeriod(OrderStatus.PENDENTE, from, to);
    long pedidosAguardandoEnvio =
        orderRepository.countByStatusAndPeriod(OrderStatus.PAGO, from, to);

    List<ResponseProduct> produtosEstoqueBaixo =
        productRepository.findLowStock(limiteEstoque)
            .stream()
            .map(productMapper::toResponse)
            .toList();

    List<ResponseSalesByProduct> topProdutos =
        orderRepository.topSalesByProduct(
            PAID_STATUSES, from, to, PageRequest.of(0, TOP_PRODUCTS_LIMIT));

    return new ResponseDashboard(faturamento, totalPedidos, ticketMedio,
                                 pedidosPendentes, pedidosAguardandoEnvio,
                                 produtosEstoqueBaixo, topProdutos);
  }
}
