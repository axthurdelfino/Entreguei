package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import application.pedija.dto.RequestProduct;
import application.pedija.dto.ResponseProduct;
import application.pedija.entities.Product;
import application.pedija.entities.enums.StockMovementType;
import application.pedija.exceptions.ResourceNotFoundException;
import application.pedija.mappers.ProductMapper;
import application.pedija.repositories.ProductRepository;

public class ProductServiceTest {


  @Mock
  private ProductRepository productRepository;

  @Mock
  private ProductMapper productMapper;

  @Mock
  private StockMovementService stockMovementService;


  @InjectMocks
  private ProductService productService;

  @BeforeEach
  void setup() {
    MockitoAnnotations.openMocks(this);
  }

  @Test
  @DisplayName("Finding all the products")
  void findAllProductsCase1() {
      Product teclado = new Product(
        1L,
        "Teclado",
        "Teclado Gamer",
        BigDecimal.valueOf(10),
        30
    );

    ResponseProduct produto = new ResponseProduct();
    produto.setId(1L);
    produto.setDescricao("Teclado Gamer");
    produto.setEstoque(30);
    produto.setNome("Teclado");
    produto.setPreco (BigDecimal.valueOf(10));


    when(productRepository.findAll()).thenReturn(List.of(teclado));
    when(productMapper.toResponse(teclado)).thenReturn(produto);

    List<ResponseProduct> result = productService.findAll();
    assertNotNull(result);
    assertEquals(1, result.size());
    assertEquals("Teclado", result.get(0).getNome());
    assertEquals(BigDecimal.valueOf(10), result.get(0).getPreco());

    verify(productRepository, times(1)).findAll();
    verify(productMapper, times(1)).toResponse(teclado);

  }
  @Test
  @DisplayName("Nao deve retornar nenhum Produto")
  void NotFindingProducts() {
    when(productRepository.findAll()).thenReturn(List.of());

    List<ResponseProduct> result = productService.findAll();

    assertTrue(result.isEmpty());
    assertNotNull(result);

    verify(productRepository).findAll();
    verifyNoInteractions(productMapper);
  }

  @Test
  @DisplayName("Finding By the Id Sucess")
  void FindingByIdSucess() {
    Product teclado = new Product(
        1L,
        "Teclado",
        "Teclado Gamer",
        BigDecimal.valueOf(10),
        30);

    ResponseProduct produto = new ResponseProduct();
    produto.setId(1L);
    produto.setDescricao("Teclado Gamer");
    produto.setEstoque(30);
    produto.setNome("Teclado");
    produto.setPreco(BigDecimal.valueOf(10));

    when(productRepository.findById(1L)).thenReturn(Optional.of(teclado));

    when(productMapper.toResponse(teclado)).thenReturn(produto);

    ResponseProduct resultado = productService.findById(1L);
    assertNotNull(resultado);
    assertEquals(produto, resultado);

    verify(productRepository, times(1)).findById(1L);
    verify(productMapper).toResponse(teclado);
  }

  @Test
  @DisplayName("Finding By The to Id Failed")
  void FindingByIdFailed() {

    when(productRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(ResourceNotFoundException.class, () -> productService.findById(99L));

    verify(productRepository).findById(99L);
    verifyNoInteractions(productMapper);

  }
  @Test
  @DisplayName("Inserting a Product Succesfully")
  void insertingCase1() {

    RequestProduct dto = new RequestProduct();
    Product pro = new Product(
        1L,
        "Teclado",
        "Teclado Gamer",
        BigDecimal.valueOf(10),
        30);
    ResponseProduct product = new ResponseProduct();
    pro.setEstoque(10);

    when(productMapper.toEntity(dto)).thenReturn(pro);
    when(productRepository.save(pro)).thenReturn(pro);
    when(productMapper.toResponse(pro)).thenReturn(product);

    ResponseProduct resultado = productService.insert(dto);

    assertNotNull(resultado);
    assertEquals(product, resultado);


    verify(productRepository, times(1)).save(pro);
    verify(productMapper).toEntity(dto);
    verify(productMapper).toResponse(pro);
    verify(stockMovementService, times(1)).recordExistingStockChange(
        eq(pro),
        eq(StockMovementType.ENTRADA),
        eq(pro.getEstoque()),
        isNull(),
        eq("Entrada gerada pela criação do produto"));

  }
}
