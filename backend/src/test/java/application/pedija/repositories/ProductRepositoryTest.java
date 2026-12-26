package application.pedija.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import application.pedija.entities.Product;

@DataJpaTest
@ActiveProfiles("test")
class ProductRepositoryTest {

  @Autowired
  private ProductRepository productRepository;

  @Test
  void shouldFindByNomeContainingCaseInsensitiveOrderedByNome() {
    productRepository.saveAll(List.of(
        new Product(null, "Café Torrado", "Desc", new BigDecimal("25.00"), 10),
        new Product(null, "Café Especial", "Desc", new BigDecimal("35.00"), 5),
        new Product(null, "Leite Integral", "Desc", new BigDecimal("6.00"), 20)));

    List<Product> result = productRepository.findByNomeContaining("café");

    assertEquals(2, result.size());
    assertEquals("Café Especial", result.get(0).getNome());
    assertEquals("Café Torrado", result.get(1).getNome());
  }

  @Test
  void shouldFindLowStockOrderedByStockAscThenNameAsc() {
    productRepository.saveAll(List.of(
        new Product(null, "Açúcar", "Desc", new BigDecimal("8.00"), 5),
        new Product(null, "Café", "Desc", new BigDecimal("20.00"), 2),
        new Product(null, "Arroz", "Desc", new BigDecimal("15.00"), 5),
        new Product(null, "Leite", "Desc", new BigDecimal("6.00"), 12)));

    List<Product> result = productRepository.findLowStock(5);

    assertEquals(3, result.size());
    assertEquals("Café", result.get(0).getNome());
    assertEquals("Arroz", result.get(1).getNome());
    assertEquals("Açúcar", result.get(2).getNome());
  }
}
