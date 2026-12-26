package application.pedija.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import application.pedija.entities.Client;
import application.pedija.entities.Order;
import application.pedija.entities.Product;
import application.pedija.entities.StockMovement;
import application.pedija.entities.enums.OrderStatus;
import application.pedija.entities.enums.PaymentMethod;
import application.pedija.entities.enums.StockMovementType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Persistence;

@DataJpaTest
@ActiveProfiles("test")
class StockMovementRepositoryTest {

  @Autowired
  private StockMovementRepository stockMovementRepository;

  @Autowired
  private ProductRepository productRepository;

  @Autowired
  private ClientRepository clientRepository;

  @Autowired
  private OrderRepository orderRepository;

  @Autowired
  private EntityManager entityManager;

  @Test
  void shouldSearchByProductTypeAndPeriodOrderedDescAndLoadAssociations() {
    Product cafe = productRepository.save(new Product(null, "Café", "Torrado", new BigDecimal("20.00"), 30));
    Product leite = productRepository.save(new Product(null, "Leite", "Integral", new BigDecimal("6.00"), 20));
    Client client = clientRepository.save(
        new Client(null, "Ana", "11111111111", "11999990001", "ana@teste.com", "Rua A, 10", null));
    Order order = orderRepository.save(
        new Order(null, client, LocalDateTime.of(2026, 12, 10, 12, 0), OrderStatus.PAGO, PaymentMethod.PIX, new BigDecimal("40.00")));

    StockMovement m1 = new StockMovement();
    m1.setProduto(cafe);
    m1.setTipo(StockMovementType.ENTRADA);
    m1.setQuantidade(50);
    m1.setDataMovimentacao(LocalDateTime.of(2026, 12, 1, 10, 0));
    m1.setDescricao("Estoque inicial");

    StockMovement m2 = new StockMovement();
    m2.setProduto(cafe);
    m2.setTipo(StockMovementType.SAIDA);
    m2.setQuantidade(2);
    m2.setDataMovimentacao(LocalDateTime.of(2026, 12, 10, 12, 5));
    m2.setPedido(order);
    m2.setDescricao("Pedido");

    StockMovement m3 = new StockMovement();
    m3.setProduto(leite);
    m3.setTipo(StockMovementType.SAIDA);
    m3.setQuantidade(4);
    m3.setDataMovimentacao(LocalDateTime.of(2026, 12, 12, 9, 0));

    stockMovementRepository.saveAll(List.of(m1, m2, m3));
    entityManager.flush();
    entityManager.clear();

    List<StockMovement> cafeSaidas = stockMovementRepository.search(
        cafe.getId(),
        StockMovementType.SAIDA,
        LocalDateTime.of(2026, 12, 1, 0, 0),
        LocalDateTime.of(2026, 12, 31, 23, 59));

    assertEquals(1, cafeSaidas.size());
    assertEquals(2, cafeSaidas.get(0).getQuantidade());
    assertTrue(Persistence.getPersistenceUtil().isLoaded(cafeSaidas.get(0), "produto"));
    assertTrue(Persistence.getPersistenceUtil().isLoaded(cafeSaidas.get(0), "pedido"));

    List<StockMovement> allInPeriod = stockMovementRepository.search(
        null,
        null,
        LocalDateTime.of(2026, 12, 1, 0, 0),
        LocalDateTime.of(2026, 12, 31, 23, 59));

    assertEquals(3, allInPeriod.size());
    assertEquals(leite.getId(), allInPeriod.get(0).getProduto().getId());
  }
}
