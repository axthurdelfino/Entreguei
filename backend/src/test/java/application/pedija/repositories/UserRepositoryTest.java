package application.pedija.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import application.pedija.entities.User;
import application.pedija.entities.enums.Role;

@DataJpaTest
@ActiveProfiles("test")
class UserRepositoryTest {

  @Autowired
  private UserRepository userRepository;

  @Test
  void shouldFindAndCheckExistenceByLogin() {
    User user = new User(null, "admin_user", "encoded-pass", null);
    user.setRole(Role.ADMIN);
    userRepository.save(user);

    Optional<User> found = userRepository.findByLogin("admin_user");

    assertTrue(found.isPresent());
    assertEquals(Role.ADMIN, found.get().getRole());
    assertTrue(userRepository.existsByLogin("admin_user"));
    assertFalse(userRepository.existsByLogin("desconhecido"));
    assertTrue(userRepository.findByLogin("desconhecido").isEmpty());
  }
}
