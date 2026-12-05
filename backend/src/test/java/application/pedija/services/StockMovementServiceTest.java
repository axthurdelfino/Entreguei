package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import application.pedija.entities.Product;
import application.pedija.entities.StockMovement;
import application.pedija.entities.enums.StockMovementType;
import application.pedija.exceptions.BusinessException;
import application.pedija.exceptions.ResourceNotFoundException;
import application.pedija.mappers.StockMovementMapper;
import application.pedija.repositories.StockMovementRepository;

@ExtendWith(MockitoExtension.class)
class StockMovementServiceTest {

  @Mock private StockMovementRepository stockMovementRepository;
  @Mock private StockMovementMapper stockMovementMapper;
  @InjectMocks private StockMovementService stockMovementService;

  @Test
  void shouldRecordPositiveStockChange() {
    Product product = new Product();

    stockMovementService.recordExistingStockChange(
        product, StockMovementType.ENTRADA, 10, null, "Entrada inicial");

    verify(stockMovementRepository).save(any(StockMovement.class));
  }

  @Test
  void shouldRejectInvalidQuantity() {
    Product product = new Product();

    assertThrows(BusinessException.class, () -> stockMovementService
        .recordExistingStockChange(product, StockMovementType.SAIDA, 0, null, "Saída"));
  }

  @Test
  void shouldRejectInvalidPeriod() {
    LocalDateTime start = LocalDateTime.of(2026, 2, 1, 0, 0);
    LocalDateTime end = LocalDateTime.of(2026, 1, 1, 0, 0);

    assertThrows(BusinessException.class, () -> stockMovementService
        .findAll(null, null, start, end));
  }

  @Test
  void shouldThrowWhenMovementDoesNotExist() {
    when(stockMovementRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(ResourceNotFoundException.class, () -> stockMovementService.findById(99L));
  }
}
