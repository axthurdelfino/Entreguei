package application.pedija.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import application.pedija.entities.Client;

@DataJpaTest
@ActiveProfiles("test")
class ClientRepositoryTest {

  @Autowired
  private ClientRepository clientRepository;

  @Test
  void shouldFindByNomeContainingCaseInsensitiveOrderedByNome() {
    clientRepository.saveAll(List.of(
        new Client(null, "Carlos Silva", "11111111111", "11999990001", "carlos@teste.com", "Rua A, 10", null),
        new Client(null, "Ana Silva", "22222222222", "11999990002", "ana@teste.com", "Rua B, 20", null),
        new Client(null, "Bruno Costa", "33333333333", "11999990003", "bruno@teste.com", "Rua C, 30", null)));

    List<Client> result = clientRepository.findByNomeContaining("SILVA");

    assertEquals(2, result.size());
    assertEquals("Ana Silva", result.get(0).getNome());
    assertEquals("Carlos Silva", result.get(1).getNome());
  }

  @Test
  void shouldFindByCpfAndEmail() {
    clientRepository.save(
        new Client(null, "Maria Souza", "44444444444", "11999990004", "maria@teste.com", "Rua D, 40", null));

    Optional<Client> byCpf = clientRepository.findByCpf("44444444444");
    Optional<Client> byEmail = clientRepository.findByEmail("maria@teste.com");

    assertTrue(byCpf.isPresent());
    assertEquals("Maria Souza", byCpf.get().getNome());
    assertTrue(byEmail.isPresent());
    assertEquals("44444444444", byEmail.get().getCpf());
    assertTrue(clientRepository.findByCpf("99999999999").isEmpty());
    assertTrue(clientRepository.findByEmail("naoexiste@teste.com").isEmpty());
  }
}
