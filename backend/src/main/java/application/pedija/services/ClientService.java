package application.pedija.services;

import application.pedija.dto.RequestClient;
import application.pedija.dto.ResponseClient;
import application.pedija.entities.Client;
import application.pedija.exceptions.BusinessException;
import application.pedija.exceptions.ResourceNotFoundException;
import application.pedija.mappers.ClientMapper;
import application.pedija.repositories.ClientRepository;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Transactional
@Service
public class ClientService {

  private final ClientRepository clientRepository;
  private final ClientMapper clientMapper;

  public ClientService(ClientRepository clientRepository,
                       ClientMapper clientMapper) {
    this.clientRepository = clientRepository;
    this.clientMapper = clientMapper;
  }

  @Transactional(readOnly = true)
  public List<ResponseClient> findAll(String nome) {
    List<Client> clients = nome == null || nome.isBlank()
                               ? clientRepository.findAll()
                               : clientRepository.findByNomeContaining(nome);

    return clients.stream().map(clientMapper::toResponse).toList();
  }

  @Transactional(readOnly = true)
  public ResponseClient findById(Long id) {
    Optional<Client> cliente = clientRepository.findById(id);
    Client client =
        cliente.orElseThrow(() -> new ResourceNotFoundException("Client", id));

    return clientMapper.toResponse(client);
  }

  public ResponseClient insert(RequestClient dto) {
    String normalizedCpf = normalizeCpf(dto.getCpf());
    String normalizedEmail = normalizeEmail(dto.getEmail());
    validateUniqueFields(null, normalizedCpf, normalizedEmail);

    Client client = clientMapper.toEntity(dto);
    client.setCpf(normalizedCpf);
    client.setEmail(normalizedEmail);
    Client saved = clientRepository.save(client);

    return clientMapper.toResponse(saved);
  }

  public ResponseClient update(Long id, RequestClient dto) {
    Client cliente = clientRepository.findById(id).orElseThrow(
        () -> new ResourceNotFoundException("Client", id));
    String normalizedCpf = normalizeCpf(dto.getCpf());
    String normalizedEmail = normalizeEmail(dto.getEmail());
    validateUniqueFields(id, normalizedCpf, normalizedEmail);

    clientMapper.updateEntity(cliente, dto);
    cliente.setCpf(normalizedCpf);
    cliente.setEmail(normalizedEmail);
    Client updated = clientRepository.save(cliente);
    return clientMapper.toResponse(updated);
  }

  public void delete(Long id) {
    Client client = clientRepository.findById(id).orElseThrow(
        () -> new ResourceNotFoundException("Client", id));
    clientRepository.delete(client);
  }

  private void validateUniqueFields(Long currentId, String cpf, String email) {
    if (cpf != null) {
      clientRepository.findByCpf(cpf).ifPresent(existing -> {
        if (currentId == null || !existing.getId().equals(currentId)) {
          throw new BusinessException("CPF já cadastrado");
        }
      });
    }
    if (email != null) {
      clientRepository.findByEmail(email).ifPresent(existing -> {
        if (currentId == null || !existing.getId().equals(currentId)) {
          throw new BusinessException("E-mail já cadastrado");
        }
      });
    }
  }

  private String normalizeCpf(String cpf) {
    if (cpf == null) {
      return null;
    }
    String digits = cpf.replaceAll("\\D", "");
    return digits.isEmpty() ? null : digits;
  }

  private String normalizeEmail(String email) {
    if (email == null) {
      return null;
    }
    String trimmed = email.trim().toLowerCase(Locale.ROOT);
    return trimmed.isEmpty() ? null : trimmed;
  }
}
