package application.pedija.repositories;

import application.pedija.entities.Client;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ClientRepository extends JpaRepository<Client, Long> {

  @Query("select c from Client c where lower(c.nome) like lower(concat('%', :nome, '%')) order by c.nome")
  List<Client> findByNomeContaining(@Param("nome") String nome);

  Optional<Client> findByCpf(String cpf);

  Optional<Client> findByEmail(String email);
}
