package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import application.pedija.dto.RequestOrder;
import application.pedija.dto.RequestOrderItem;
import application.pedija.dto.RequestOrderStatus;
import application.pedija.dto.ResponseOrder;
import application.pedija.dto.ResponseOrderItem;
import application.pedija.entities.Client;
import application.pedija.entities.Order;
import application.pedija.entities.OrderItem;
import application.pedija.entities.Product;
import application.pedija.entities.enums.OrderStatus;
import application.pedija.entities.enums.PaymentMethod;
import application.pedija.entities.enums.StockMovementType;
import application.pedija.exceptions.BusinessException;
import application.pedija.mappers.OrderItemMapper;
import application.pedija.mappers.OrderMapper;
import application.pedija.repositories.ClientRepository;
import application.pedija.repositories.OrderRepository;
import application.pedija.repositories.ProductRepository;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

  @Mock
  private ClientRepository clientRepository;

  @Mock
  private ProductRepository productRepository;

  @Mock
  private OrderRepository orderRepository;

  @Mock
  private OrderMapper orderMapper;

  @Mock
  private OrderItemMapper orderItemMapper;

  @Mock
  private StockMovementService stockMovementService;

  @InjectMocks
  private OrderService orderService;

  private Client client;
  private Product product;

  @BeforeEach
  void setup() {
    client = new Client(1L, "Arthur", "12345678901", "11987654321",
        "arthur@email.com", "Rua A", LocalDateTime.now());
    product = new Product(1L, "Teclado", "Teclado gamer", BigDecimal.TEN, 10);
  }

  @Test
  void shouldFindOrderAndCalculateItemSubtotal() {
    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.PAGO,
        PaymentMethod.PIX, BigDecimal.valueOf(30));
    OrderItem item = new OrderItem(order, product, 3, BigDecimal.TEN);
    order.addItem(item);

    ResponseOrderItem responseItem = new ResponseOrderItem();
    responseItem.setProdutoId(1L);
    responseItem.setSubtotal(BigDecimal.valueOf(30));
    ResponseOrder response = new ResponseOrder();
    response.setId(1L);

    when(orderRepository.findById(1L)).thenReturn(Optional.of(order));
    when(orderItemMapper.toResponse(item, BigDecimal.valueOf(30)))
        .thenReturn(responseItem);
    when(orderMapper.toResponse(order, List.of(responseItem))).thenReturn(response);

    ResponseOrder result = orderService.findById(1L);

    assertEquals(response, result);
    verify(orderItemMapper).toResponse(item, BigDecimal.valueOf(30));
    verify(orderMapper).toResponse(order, List.of(responseItem));
  }

  @Test
  void shouldRejectInvalidSearchPriceRange() {
    assertThrows(BusinessException.class,
        () -> orderService.search(null, null, BigDecimal.TEN, BigDecimal.ONE));

    verify(orderRepository, never()).search(any(), any(), any(), any());
  }

  @Test
  void shouldDeleteCancelledOrder() {
    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.CANCELADO,
        PaymentMethod.PIX, BigDecimal.ZERO);
    when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

    orderService.delete(1L);

    verify(orderRepository).delete(order);
  }

  @Test
  void shouldRejectDeletingActiveOrder() {
    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.PAGO,
        PaymentMethod.PIX, BigDecimal.ZERO);
    when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

    assertThrows(BusinessException.class, () -> orderService.delete(1L));

    verify(orderRepository, never()).delete(any(Order.class));
  }

  @Test
  void shouldCreateOrderReduceStockAndRecordExit() {
    RequestOrder request = new RequestOrder();
    request.setClienteId(1L);
    request.setPaymentMethod(PaymentMethod.PIX);
    RequestOrderItem requestItem = new RequestOrderItem();
    requestItem.setProdutoId(1L);
    requestItem.setQuantidade(2);
    request.setItems(List.of(requestItem));

    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.PENDENTE,
        PaymentMethod.PIX, null);
    OrderItem item = new OrderItem(order, product, 2, product.getPreco());
    ResponseOrderItem responseItem = new ResponseOrderItem();
    ResponseOrder response = new ResponseOrder();
    response.setId(1L);

    when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
    when(orderMapper.toEntity(request, client)).thenReturn(order);
    when(productRepository.findById(1L)).thenReturn(Optional.of(product));
    when(orderItemMapper.toEntity(any(RequestOrderItem.class), eq(order), eq(product)))
        .thenReturn(item);
    when(orderRepository.save(order)).thenReturn(order);
    when(orderItemMapper.toResponse(item, BigDecimal.valueOf(20)))
        .thenReturn(responseItem);
    when(orderMapper.toResponse(order, List.of(responseItem))).thenReturn(response);

    ResponseOrder result = orderService.insert(request);

    assertEquals(response, result);
    assertEquals(8, product.getEstoque());
    assertEquals(BigDecimal.valueOf(20), order.getValorTotal());
    verify(stockMovementService).recordExistingStockChange(
        product, StockMovementType.SAIDA, 2, order, "Saída gerada pelo pedido #1");
  }

  @Test
  void shouldRejectOrderWhenStockIsInsufficient() {
    RequestOrder request = new RequestOrder();
    request.setClienteId(1L);
    request.setPaymentMethod(PaymentMethod.PIX);
    RequestOrderItem requestItem = new RequestOrderItem();
    requestItem.setProdutoId(1L);
    requestItem.setQuantidade(11);
    request.setItems(List.of(requestItem));

    Order order = new Order();
    when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
    when(orderMapper.toEntity(request, client)).thenReturn(order);
    when(productRepository.findById(1L)).thenReturn(Optional.of(product));

    assertThrows(BusinessException.class, () -> orderService.insert(request));

    verify(orderRepository, never()).save(any(Order.class));
    verify(stockMovementService, never()).recordExistingStockChange(
        any(), any(), any(), any(), any());
  }

  @Test
  void shouldCancelOrderRestoreStockAndRecordEntry() {
    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.PENDENTE,
        PaymentMethod.PIX, BigDecimal.valueOf(20));
    OrderItem item = new OrderItem(order, product, 2, BigDecimal.TEN);
    order.addItem(item);
    RequestOrderStatus request = new RequestOrderStatus(OrderStatus.CANCELADO);
    ResponseOrderItem responseItem = new ResponseOrderItem();
    ResponseOrder response = new ResponseOrder();

    when(orderRepository.findById(1L)).thenReturn(Optional.of(order));
    when(orderRepository.save(order)).thenReturn(order);
    when(orderItemMapper.toResponse(item, BigDecimal.valueOf(20))).thenReturn(responseItem);
    when(orderMapper.toResponse(order, List.of(responseItem))).thenReturn(response);

    ResponseOrder result = orderService.updatedOrder(1L, request);

    assertEquals(response, result);
    assertEquals(OrderStatus.CANCELADO, order.getOrderStatus());
    assertEquals(12, product.getEstoque());
    verify(stockMovementService).recordExistingStockChange(
        product, StockMovementType.ENTRADA, 2, order,
        "Estorno gerado pelo cancelamento do pedido #1");
  }

  @Test
  void shouldRejectInvalidStatusTransition() {
    Order order = new Order(1L, client, LocalDateTime.now(), OrderStatus.PENDENTE,
        PaymentMethod.PIX, BigDecimal.ZERO);
    when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

    assertThrows(BusinessException.class,
        () -> orderService.updatedOrder(1L, new RequestOrderStatus(OrderStatus.ENVIADO)));

    verify(orderRepository, never()).save(any(Order.class));
  }
}
