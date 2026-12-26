package application.pedija.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import application.pedija.dto.ResponsePaymentPivot;
import application.pedija.dto.ResponseSalesByProduct;
import application.pedija.entities.Client;
import application.pedija.entities.Order;
import application.pedija.entities.OrderItem;
import application.pedija.entities.Product;
import application.pedija.entities.enums.OrderStatus;
import application.pedija.entities.enums.PaymentMethod;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Persistence;

@DataJpaTest
@ActiveProfiles("test")
class OrderRepositoryTest {

  @Autowired
  private OrderRepository orderRepository;

  @Autowired
  private ClientRepository clientRepository;

  @Autowired
  private ProductRepository productRepository;

  @Autowired
  private EntityManager entityManager;

  private Client ana;
  private Client bruno;
  private Product cafe;
  private Product acucar;

  @BeforeEach
  void setUp() {
    ana = clientRepository.save(
        new Client(null, "Ana", "11111111111", "11999990001", "ana@teste.com", "Rua A, 10", null));
    bruno = clientRepository.save(
        new Client(null, "Bruno", "22222222222", "11999990002", "bruno@teste.com", "Rua B, 20", null));
    cafe = productRepository.save(new Product(null, "Café", "Torrado", new BigDecimal("20.00"), 50));
    acucar = productRepository.save(new Product(null, "Açúcar", "Refinado", new BigDecimal("10.00"), 50));

    // Order 1: PAGO via PIX (100.00) -> 4 Café (80) + 2 Açúcar (20)
    Order o1 = new Order(null, ana, LocalDateTime.of(2026, 12, 5, 10, 0),
        OrderStatus.PAGO, PaymentMethod.PIX, new BigDecimal("100.00"));
    o1.addItem(new OrderItem(o1, cafe, 4, new BigDecimal("20.00")));
    o1.addItem(new OrderItem(o1, acucar, 2, new BigDecimal("10.00")));

    // Order 2: ENVIADO via CARTAO (60.00) -> 3 Café (60)
    Order o2 = new Order(null, bruno, LocalDateTime.of(2026, 12, 10, 14, 0),
        OrderStatus.ENVIADO, PaymentMethod.CARTAO, new BigDecimal("60.00"));
    o2.addItem(new OrderItem(o2, cafe, 3, new BigDecimal("20.00")));

    // Order 3: PENDENTE via DINHEIRO (30.00) -> 3 Açúcar (30)
    Order o3 = new Order(null, ana, LocalDateTime.of(2026, 12, 12, 9, 0),
        OrderStatus.PENDENTE, PaymentMethod.DINHEIRO, new BigDecimal("30.00"));
    o3.addItem(new OrderItem(o3, acucar, 3, new BigDecimal("10.00")));

    orderRepository.saveAll(List.of(o1, o2, o3));
    entityManager.flush();
    entityManager.clear();
  }

  @Test
  void shouldSearchWithFiltersAndEagerlyLoadGraph() {
    List<Order> result = orderRepository.search(
        OrderStatus.PAGO, ana.getId(), new BigDecimal("50.00"), new BigDecimal("150.00"));

    assertEquals(1, result.size());
    Order loaded = result.get(0);
    assertEquals(0, new BigDecimal("100.00").compareTo(loaded.getValorTotal()));
    assertTrue(Persistence.getPersistenceUtil().isLoaded(loaded, "client"));
    assertTrue(Persistence.getPersistenceUtil().isLoaded(loaded, "items"));
    assertEquals(2, loaded.getItems().size());
    assertTrue(Persistence.getPersistenceUtil().isLoaded(loaded.getItems().get(0), "produto"));
  }

  @Test
  void shouldAggregateSalesByProductAndLimitTopProducts() {
    List<OrderStatus> paid = List.of(OrderStatus.PAGO, OrderStatus.ENVIADO);
    LocalDateTime start = LocalDateTime.of(2026, 12, 1, 0, 0);
    LocalDateTime end = LocalDateTime.of(2026, 12, 31, 23, 59);

    List<ResponseSalesByProduct> all = orderRepository.salesByProduct(paid, start, end);
    assertEquals(2, all.size());
    assertEquals("Café", all.get(0).produtoNome());
    assertEquals(7L, all.get(0).quantidadeVendida());
    assertEquals(0, new BigDecimal("140.00").compareTo(all.get(0).valorTotal()));
    assertEquals("Açúcar", all.get(1).produtoNome());
    assertEquals(2L, all.get(1).quantidadeVendida());

    List<ResponseSalesByProduct> top1 = orderRepository.topSalesByProduct(paid, start, end, PageRequest.of(0, 1));
    assertEquals(1, top1.size());
    assertEquals("Café", top1.get(0).produtoNome());
  }

  @Test
  void shouldBuildSalesPivotByPaymentMethod() {
    List<OrderStatus> paid = List.of(OrderStatus.PAGO, OrderStatus.ENVIADO);
    LocalDateTime start = LocalDateTime.of(2026, 12, 1, 0, 0);
    LocalDateTime end = LocalDateTime.of(2026, 12, 31, 23, 59);

    List<ResponsePaymentPivot> pivot = orderRepository.salesPivotByPayment(paid, start, end);
    assertEquals(2, pivot.size());

    // Ordered alphabetically by product name: Açúcar, Café
    ResponsePaymentPivot acucarRow = pivot.get(0);
    assertEquals("Açúcar", acucarRow.produtoNome());
    assertEquals(0, new BigDecimal("20.00").compareTo(acucarRow.pix()));
    assertEquals(0, BigDecimal.ZERO.compareTo(acucarRow.cartao()));
    assertEquals(0, BigDecimal.ZERO.compareTo(acucarRow.dinheiro()));
    assertEquals(0, new BigDecimal("20.00").compareTo(acucarRow.total()));

    ResponsePaymentPivot cafeRow = pivot.get(1);
    assertEquals("Café", cafeRow.produtoNome());
    assertEquals(0, new BigDecimal("80.00").compareTo(cafeRow.pix()));
    assertEquals(0, new BigDecimal("60.00").compareTo(cafeRow.cartao()));
    assertEquals(0, BigDecimal.ZERO.compareTo(cafeRow.dinheiro()));
    assertEquals(0, new BigDecimal("140.00").compareTo(cafeRow.total()));
  }

  @Test
  void shouldComputeDashboardPeriodAggregations() {
    List<OrderStatus> paid = List.of(OrderStatus.PAGO, OrderStatus.ENVIADO);
    LocalDateTime start = LocalDateTime.of(2026, 12, 1, 0, 0);
    LocalDateTime end = LocalDateTime.of(2026, 12, 31, 23, 59);

    assertEquals(0, new BigDecimal("160.00").compareTo(orderRepository.sumRevenueByPeriod(paid, start, end)));
    assertEquals(3L, orderRepository.countByPeriod(start, end));
    assertEquals(2L, orderRepository.countByStatusesAndPeriod(paid, start, end));
    assertEquals(1L, orderRepository.countByStatusAndPeriod(OrderStatus.PENDENTE, start, end));
    assertEquals(1L, orderRepository.countByStatusAndPeriod(OrderStatus.PAGO, start, end));

    // Empty period should coalesce revenue to 0
    LocalDateTime emptyStart = LocalDateTime.of(2025, 1, 1, 0, 0);
    LocalDateTime emptyEnd = LocalDateTime.of(2025, 1, 31, 23, 59);
    assertEquals(0, BigDecimal.ZERO.compareTo(orderRepository.sumRevenueByPeriod(paid, emptyStart, emptyEnd)));
  }
}
