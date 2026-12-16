package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

import application.pedija.dto.ResponseDashboard;
import application.pedija.dto.ResponseProduct;
import application.pedija.dto.ResponseSalesByProduct;
import application.pedija.entities.Product;
import application.pedija.entities.enums.OrderStatus;
import application.pedija.exceptions.BusinessException;
import application.pedija.mappers.ProductMapper;
import application.pedija.repositories.OrderRepository;
import application.pedija.repositories.ProductRepository;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

  @Mock
  private OrderRepository orderRepository;

  @Mock
  private ProductRepository productRepository;

  @Mock
  private ProductMapper productMapper;

  @InjectMocks
  private DashboardService dashboardService;

  @Test
  void shouldReturnAggregatedDashboardMetrics() {
    LocalDateTime inicio = LocalDateTime.of(2026, 12, 1, 0, 0);
    LocalDateTime fim = LocalDateTime.of(2026, 12, 15, 23, 59);
    List<OrderStatus> paidStatuses = List.of(OrderStatus.PAGO, OrderStatus.ENVIADO);

    Product cafe = new Product(1L, "Café", "Torrado", new BigDecimal("20.00"), 3);
    ResponseProduct cafeDto = new ResponseProduct();
    cafeDto.setId(1L);
    cafeDto.setNome("Café");
    cafeDto.setEstoque(3);

    ResponseSalesByProduct topCafe = new ResponseSalesByProduct(1L, "Café", 10L, new BigDecimal("200.00"));

    when(orderRepository.sumRevenueByPeriod(paidStatuses, inicio, fim)).thenReturn(new BigDecimal("250.00"));
    when(orderRepository.countByPeriod(inicio, fim)).thenReturn(5L);
    when(orderRepository.countByStatusesAndPeriod(paidStatuses, inicio, fim)).thenReturn(3L);
    when(orderRepository.countByStatusAndPeriod(OrderStatus.PENDENTE, inicio, fim)).thenReturn(1L);
    when(orderRepository.countByStatusAndPeriod(OrderStatus.PAGO, inicio, fim)).thenReturn(2L);
    when(productRepository.findLowStock(5)).thenReturn(List.of(cafe));
    when(productMapper.toResponse(cafe)).thenReturn(cafeDto);
    when(orderRepository.topSalesByProduct(paidStatuses, inicio, fim, PageRequest.of(0, 5)))
        .thenReturn(List.of(topCafe));

    ResponseDashboard result = dashboardService.getDashboard(inicio, fim, null);

    assertEquals(new BigDecimal("250.00"), result.faturamento());
    assertEquals(5L, result.totalPedidos());
    assertEquals(new BigDecimal("83.33"), result.ticketMedio());
    assertEquals(1L, result.pedidosPendentes());
    assertEquals(2L, result.pedidosAguardandoEnvio());
    assertEquals(1, result.produtosEstoqueBaixo().size());
    assertEquals(1, result.topProdutos().size());
  }

  @Test
  void shouldReturnZeroTicketMedioWhenNoPaidOrders() {
    when(orderRepository.sumRevenueByPeriod(any(), any(), any())).thenReturn(BigDecimal.ZERO);
    when(orderRepository.countByPeriod(any(), any())).thenReturn(0L);
    when(orderRepository.countByStatusesAndPeriod(any(), any(), any())).thenReturn(0L);
    when(orderRepository.countByStatusAndPeriod(eq(OrderStatus.PENDENTE), any(), any())).thenReturn(0L);
    when(orderRepository.countByStatusAndPeriod(eq(OrderStatus.PAGO), any(), any())).thenReturn(0L);
    when(productRepository.findLowStock(10)).thenReturn(List.of());
    when(orderRepository.topSalesByProduct(any(), any(), any(), eq(PageRequest.of(0, 5)))).thenReturn(List.of());

    ResponseDashboard result = dashboardService.getDashboard(null, null, 10);

    assertEquals(new BigDecimal("0.00"), result.faturamento());
    assertEquals(new BigDecimal("0.00"), result.ticketMedio());
    assertEquals(0L, result.totalPedidos());
  }

  @Test
  void shouldRejectInvalidPeriod() {
    LocalDateTime inicio = LocalDateTime.of(2026, 12, 15, 0, 0);
    LocalDateTime fim = LocalDateTime.of(2026, 12, 1, 0, 0);

    assertThrows(BusinessException.class, () -> dashboardService.getDashboard(inicio, fim, 5));
  }

  @Test
  void shouldRejectNegativeLowStockThreshold() {
    assertThrows(BusinessException.class, () -> dashboardService.getDashboard(null, null, -1));
  }
}
