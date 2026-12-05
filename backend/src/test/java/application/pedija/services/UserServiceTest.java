package application.pedija.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import application.pedija.dto.RequestUser;
import application.pedija.dto.ResponseUser;
import application.pedija.entities.User;
import application.pedija.entities.enums.Role;
import application.pedija.exceptions.BusinessException;
import application.pedija.mappers.UserMapper;
import application.pedija.repositories.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

  @Mock private UserRepository userRepository;
  @Mock private UserMapper userMapper;
  @Mock private PasswordEncoder passwordEncoder;
  @InjectMocks private UserService userService;

  @Test
  void shouldCreateUserWithEncodedPasswordAndUserRole() {
    RequestUser dto = new RequestUser();
    dto.setLogin("arthur");
    dto.setSenha("password");
    User user = new User();
    ResponseUser response = new ResponseUser();
    when(userRepository.existsByLogin("arthur")).thenReturn(false);
    when(userMapper.toEntity(dto)).thenReturn(user);
    when(passwordEncoder.encode("password")).thenReturn("encoded");
    when(userRepository.save(user)).thenReturn(user);
    when(userMapper.toResponse(user)).thenReturn(response);

    assertEquals(response, userService.insert(dto));

    assertEquals("encoded", user.getPassword());
    assertEquals(Role.USER, user.getRole());
    verify(userRepository).save(user);
    verify(passwordEncoder).encode("password");
  }

  @Test
  void shouldRejectDuplicatedLogin() {
    RequestUser dto = new RequestUser();
    dto.setLogin("arthur");
    when(userRepository.existsByLogin("arthur")).thenReturn(true);

    assertThrows(BusinessException.class, () -> userService.insert(dto));
  }

  @Test
  void shouldRejectUpdateWhenLoginBelongsToAnotherUser() {
    RequestUser dto = new RequestUser();
    dto.setLogin("other");
    User current = new User();
    current.setId(1L);
    User existing = new User();
    existing.setId(2L);
    when(userRepository.findById(1L)).thenReturn(Optional.of(current));
    when(userRepository.findByLogin("other")).thenReturn(Optional.of(existing));

    assertThrows(BusinessException.class, () -> userService.update(1L, dto));
  }

  @Test
  void shouldDeleteUser() {
    User user = new User();
    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    userService.delete(1L);

    verify(userRepository).delete(user);
  }
}
