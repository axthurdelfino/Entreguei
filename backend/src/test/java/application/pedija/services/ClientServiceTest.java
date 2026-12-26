package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import application.pedija.dto.RequestClient;
import application.pedija.dto.ResponseClient;
import application.pedija.entities.Client;
import application.pedija.exceptions.BusinessException;
import application.pedija.exceptions.ResourceNotFoundException;
import application.pedija.mappers.ClientMapper;
import application.pedija.repositories.ClientRepository;

@ExtendWith(MockitoExtension.class)
class ClientServiceTest {

  @Mock private ClientRepository clientRepository;
  @Mock private ClientMapper clientMapper;
  @InjectMocks private ClientService clientService;

  @Test
  void shouldFindClientsByName() {
    Client client = new Client();
    ResponseClient response = new ResponseClient();
    when(clientRepository.findByNomeContaining("ana")).thenReturn(List.of(client));
    when(clientMapper.toResponse(client)).thenReturn(response);

    List<ResponseClient> result = clientService.findAll("ana");

    assertEquals(List.of(response), result);
    verify(clientRepository).findByNomeContaining("ana");
    verify(clientMapper).toResponse(client);
  }

  @Test
  void shouldInsertClient() {
    RequestClient dto = new RequestClient();
    Client client = new Client();
    ResponseClient response = new ResponseClient();
    when(clientMapper.toEntity(dto)).thenReturn(client);
    when(clientRepository.save(client)).thenReturn(client);
    when(clientMapper.toResponse(client)).thenReturn(response);

    assertEquals(response, clientService.insert(dto));

    verify(clientRepository).save(client);
    verify(clientMapper).toEntity(dto);
    verify(clientMapper).toResponse(client);
  }

  @Test
  void shouldUpdateClient() {
    Client client = new Client();
    RequestClient dto = new RequestClient();
    ResponseClient response = new ResponseClient();
    when(clientRepository.findById(1L)).thenReturn(Optional.of(client));
    when(clientRepository.save(client)).thenReturn(client);
    when(clientMapper.toResponse(client)).thenReturn(response);

    assertEquals(response, clientService.update(1L, dto));

    verify(clientMapper).updateEntity(client, dto);
    verify(clientRepository).save(client);
  }

  @Test
  void shouldDeleteClient() {
    Client client = new Client();
    when(clientRepository.findById(1L)).thenReturn(Optional.of(client));

    clientService.delete(1L);

    verify(clientRepository).delete(client);
  }

  @Test
  void shouldThrowWhenClientDoesNotExist() {
    when(clientRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(ResourceNotFoundException.class, () -> clientService.findById(99L));
  }

  @Test
  void shouldNormalizeCpfAndEmailOnInsert() {
    RequestClient dto = new RequestClient();
    dto.setCpf("123.456.789-01");
    dto.setEmail("  Ana.Silva@Email.COM  ");
    Client client = new Client();
    ResponseClient response = new ResponseClient();

    when(clientRepository.findByCpf("12345678901")).thenReturn(Optional.empty());
    when(clientRepository.findByEmail("ana.silva@email.com")).thenReturn(Optional.empty());
    when(clientMapper.toEntity(dto)).thenReturn(client);
    when(clientRepository.save(client)).thenReturn(client);
    when(clientMapper.toResponse(client)).thenReturn(response);

    assertEquals(response, clientService.insert(dto));
    assertEquals("12345678901", client.getCpf());
    assertEquals("ana.silva@email.com", client.getEmail());
  }

  @Test
  void shouldRejectDuplicateCpfWithDifferentMask() {
    RequestClient dto = new RequestClient();
    dto.setCpf("111.111.111-11");
    Client existing = new Client();
    existing.setId(2L);
    when(clientRepository.findByCpf("11111111111")).thenReturn(Optional.of(existing));

    assertThrows(BusinessException.class, () -> clientService.insert(dto));
  }

  @Test
  void shouldRejectDuplicateEmailIgnoringCase() {
    RequestClient dto = new RequestClient();
    dto.setEmail("ANA@TESTE.COM");
    Client existing = new Client();
    existing.setId(2L);
    when(clientRepository.findByEmail("ana@teste.com")).thenReturn(Optional.of(existing));

    assertThrows(BusinessException.class, () -> clientService.insert(dto));
  }
}
