package com.userservice.service;

import com.userservice.dto.*;
import com.userservice.entity.User;
import com.userservice.exception.UserAlreadyExistsException;
import com.userservice.exception.UserNotFoundException;
import com.userservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    private User testUser;
    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setUsername("testuser");
        testUser.setEmail("test@example.com");
        testUser.setPasswordHash("hashedPassword");
        testUser.setRole(User.Role.USER);
        testUser.setCreatedAt(LocalDateTime.now());

        registerRequest = new RegisterRequest("testuser", "test@example.com", "password123");
        loginRequest = new LoginRequest("testuser", "password123");
    }

    @Test
    void registerUser_Success() {
        // Given
        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(userRepository.existsByEmail("test@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        when(jwtService.generateToken(testUser)).thenReturn("jwt-token");

        // When
        AuthResponse response = userService.registerUser(registerRequest);

        // Then
        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
        assertEquals(1L, response.getUserId());
        assertEquals("testuser", response.getUsername());
        assertEquals("test@example.com", response.getEmail());
        assertEquals("USER", response.getRole());

        verify(userRepository).existsByUsername("testuser");
        verify(userRepository).existsByEmail("test@example.com");
        verify(passwordEncoder).encode("password123");
        verify(userRepository).save(any(User.class));
        verify(jwtService).generateToken(testUser);
    }

    @Test
    void registerUser_UsernameAlreadyExists_ThrowsException() {
        // Given
        when(userRepository.existsByUsername("testuser")).thenReturn(true);

        // When & Then
        UserAlreadyExistsException exception = assertThrows(
            UserAlreadyExistsException.class,
            () -> userService.registerUser(registerRequest)
        );

        assertEquals("Username already exists: testuser", exception.getMessage());
        verify(userRepository).existsByUsername("testuser");
        verify(userRepository, never()).existsByEmail(anyString());
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerUser_EmailAlreadyExists_ThrowsException() {
        // Given
        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(userRepository.existsByEmail("test@example.com")).thenReturn(true);

        // When & Then
        UserAlreadyExistsException exception = assertThrows(
            UserAlreadyExistsException.class,
            () -> userService.registerUser(registerRequest)
        );

        assertEquals("Email already exists: test@example.com", exception.getMessage());
        verify(userRepository).existsByUsername("testuser");
        verify(userRepository).existsByEmail("test@example.com");
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void loginUser_Success() {
        // Given
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("password123", "hashedPassword")).thenReturn(true);
        when(jwtService.generateToken(testUser)).thenReturn("jwt-token");

        // When
        AuthResponse response = userService.loginUser(loginRequest);

        // Then
        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
        assertEquals(1L, response.getUserId());
        assertEquals("testuser", response.getUsername());
        assertEquals("test@example.com", response.getEmail());
        assertEquals("USER", response.getRole());

        verify(userRepository).findByUsername("testuser");
        verify(passwordEncoder).matches("password123", "hashedPassword");
        verify(jwtService).generateToken(testUser);
    }

    @Test
    void loginUser_UserNotFound_ThrowsException() {
        // Given
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.empty());

        // When & Then
        UserNotFoundException exception = assertThrows(
            UserNotFoundException.class,
            () -> userService.loginUser(loginRequest)
        );

        assertEquals("Invalid username or password", exception.getMessage());
        verify(userRepository).findByUsername("testuser");
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void loginUser_InvalidPassword_ThrowsException() {
        // Given
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("password123", "hashedPassword")).thenReturn(false);

        // When & Then
        UserNotFoundException exception = assertThrows(
            UserNotFoundException.class,
            () -> userService.loginUser(loginRequest)
        );

        assertEquals("Invalid username or password", exception.getMessage());
        verify(userRepository).findByUsername("testuser");
        verify(passwordEncoder).matches("password123", "hashedPassword");
        verify(jwtService, never()).generateToken(any(User.class));
    }

    @Test
    void getUserProfile_Success() {
        // Given
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        // When
        UserProfileResponse response = userService.getUserProfile(1L);

        // Then
        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("testuser", response.getUsername());
        assertEquals("test@example.com", response.getEmail());
        assertEquals("USER", response.getRole());
        assertNotNull(response.getCreatedAt());

        verify(userRepository).findById(1L);
    }

    @Test
    void getUserProfile_UserNotFound_ThrowsException() {
        // Given
        when(userRepository.findById(1L)).thenReturn(Optional.empty());

        // When & Then
        UserNotFoundException exception = assertThrows(
            UserNotFoundException.class,
            () -> userService.getUserProfile(1L)
        );

        assertEquals("User not found with id: 1", exception.getMessage());
        verify(userRepository).findById(1L);
    }

    @Test
    void getUserProfileByUsername_Success() {
        // Given
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(testUser));

        // When
        UserProfileResponse response = userService.getUserProfileByUsername("testuser");

        // Then
        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("testuser", response.getUsername());
        assertEquals("test@example.com", response.getEmail());
        assertEquals("USER", response.getRole());
        assertNotNull(response.getCreatedAt());

        verify(userRepository).findByUsername("testuser");
    }

    @Test
    void getUserProfileByUsername_UserNotFound_ThrowsException() {
        // Given
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.empty());

        // When & Then
        UserNotFoundException exception = assertThrows(
            UserNotFoundException.class,
            () -> userService.getUserProfileByUsername("testuser")
        );

        assertEquals("User not found with username: testuser", exception.getMessage());
        verify(userRepository).findByUsername("testuser");
    }

    @Test
    void validateToken_ValidToken_Success() {
        // Given
        String token = "valid-jwt-token";
        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.isTokenExpired(token)).thenReturn(false);
        when(jwtService.getUserIdFromToken(token)).thenReturn(1L);
        when(jwtService.getUsernameFromToken(token)).thenReturn("testuser");
        when(jwtService.getRoleFromToken(token)).thenReturn("USER");
        when(userRepository.existsById(1L)).thenReturn(true);

        // When
        TokenValidationResponse response = userService.validateToken(token);

        // Then
        assertTrue(response.isValid());
        assertEquals(1L, response.getUserId());
        assertEquals("testuser", response.getUsername());
        assertEquals("USER", response.getRole());

        verify(jwtService).validateToken(token);
        verify(jwtService).isTokenExpired(token);
        verify(jwtService).getUserIdFromToken(token);
        verify(jwtService).getUsernameFromToken(token);
        verify(jwtService).getRoleFromToken(token);
        verify(userRepository).existsById(1L);
    }

    @Test
    void validateToken_InvalidToken_ReturnsFalse() {
        // Given
        String token = "invalid-jwt-token";
        when(jwtService.validateToken(token)).thenReturn(false);

        // When
        TokenValidationResponse response = userService.validateToken(token);

        // Then
        assertFalse(response.isValid());
        assertEquals("Invalid token", response.getMessage());

        verify(jwtService).validateToken(token);
        verify(jwtService, never()).isTokenExpired(anyString());
    }

    @Test
    void validateToken_ExpiredToken_ReturnsFalse() {
        // Given
        String token = "expired-jwt-token";
        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.isTokenExpired(token)).thenReturn(true);

        // When
        TokenValidationResponse response = userService.validateToken(token);

        // Then
        assertFalse(response.isValid());
        assertEquals("Token expired", response.getMessage());

        verify(jwtService).validateToken(token);
        verify(jwtService).isTokenExpired(token);
        verify(jwtService, never()).getUserIdFromToken(anyString());
    }

    @Test
    void validateToken_UserNotFound_ReturnsFalse() {
        // Given
        String token = "valid-jwt-token";
        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.isTokenExpired(token)).thenReturn(false);
        when(jwtService.getUserIdFromToken(token)).thenReturn(1L);
        when(jwtService.getUsernameFromToken(token)).thenReturn("testuser");
        when(jwtService.getRoleFromToken(token)).thenReturn("USER");
        when(userRepository.existsById(1L)).thenReturn(false);

        // When
        TokenValidationResponse response = userService.validateToken(token);

        // Then
        assertFalse(response.isValid());
        assertEquals("User not found", response.getMessage());

        verify(userRepository).existsById(1L);
    }

    @Test
    void validateToken_ExceptionThrown_ReturnsFalse() {
        // Given
        String token = "malformed-token";
        when(jwtService.validateToken(token)).thenThrow(new RuntimeException("Token parsing error"));

        // When
        TokenValidationResponse response = userService.validateToken(token);

        // Then
        assertFalse(response.isValid());
        assertTrue(response.getMessage().contains("Token validation failed"));

        verify(jwtService).validateToken(token);
    }
}