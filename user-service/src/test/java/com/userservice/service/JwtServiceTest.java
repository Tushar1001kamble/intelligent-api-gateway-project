package com.userservice.service;

import com.userservice.entity.User;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;
    private User testUser;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        
        // Set test JWT configuration using reflection
        ReflectionTestUtils.setField(jwtService, "jwtSecret", "mySecretKeyForTestingPurposesOnlyThisIsAVeryLongSecretKey");
        ReflectionTestUtils.setField(jwtService, "jwtExpiration", 86400000L); // 24 hours

        testUser = new User();
        testUser.setId(1L);
        testUser.setUsername("testuser");
        testUser.setEmail("test@example.com");
        testUser.setPasswordHash("hashedPassword");
        testUser.setRole(User.Role.USER);
        testUser.setCreatedAt(LocalDateTime.now());
    }

    @Test
    void generateToken_Success() {
        // When
        String token = jwtService.generateToken(testUser);

        // Then
        assertNotNull(token);
        assertFalse(token.isEmpty());
        assertTrue(token.contains("."));
        
        // Verify token structure (JWT has 3 parts separated by dots)
        String[] tokenParts = token.split("\\.");
        assertEquals(3, tokenParts.length);
    }

    @Test
    void validateToken_ValidToken_ReturnsTrue() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        boolean isValid = jwtService.validateToken(token);

        // Then
        assertTrue(isValid);
    }

    @Test
    void validateToken_InvalidToken_ReturnsFalse() {
        // Given
        String invalidToken = "invalid.jwt.token";

        // When
        boolean isValid = jwtService.validateToken(invalidToken);

        // Then
        assertFalse(isValid);
    }

    @Test
    void validateToken_MalformedToken_ReturnsFalse() {
        // Given
        String malformedToken = "malformed-token-without-dots";

        // When
        boolean isValid = jwtService.validateToken(malformedToken);

        // Then
        assertFalse(isValid);
    }

    @Test
    void validateToken_EmptyToken_ReturnsFalse() {
        // Given
        String emptyToken = "";

        // When
        boolean isValid = jwtService.validateToken(emptyToken);

        // Then
        assertFalse(isValid);
    }

    @Test
    void validateToken_NullToken_ReturnsFalse() {
        // Given
        String nullToken = null;

        // When
        boolean isValid = jwtService.validateToken(nullToken);

        // Then
        assertFalse(isValid);
    }

    @Test
    void getUsernameFromToken_ValidToken_ReturnsUsername() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        String username = jwtService.getUsernameFromToken(token);

        // Then
        assertEquals("testuser", username);
    }

    @Test
    void getUserIdFromToken_ValidToken_ReturnsUserId() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        Long userId = jwtService.getUserIdFromToken(token);

        // Then
        assertEquals(1L, userId);
    }

    @Test
    void getRoleFromToken_ValidToken_ReturnsRole() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        String role = jwtService.getRoleFromToken(token);

        // Then
        assertEquals("USER", role);
    }

    @Test
    void getEmailFromToken_ValidToken_ReturnsEmail() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        String email = jwtService.getEmailFromToken(token);

        // Then
        assertEquals("test@example.com", email);
    }

    @Test
    void getUsernameFromToken_InvalidToken_ThrowsException() {
        // Given
        String invalidToken = "invalid.jwt.token";

        // When & Then
        assertThrows(JwtException.class, () -> {
            jwtService.getUsernameFromToken(invalidToken);
        });
    }

    @Test
    void getUserIdFromToken_InvalidToken_ThrowsException() {
        // Given
        String invalidToken = "invalid.jwt.token";

        // When & Then
        assertThrows(JwtException.class, () -> {
            jwtService.getUserIdFromToken(invalidToken);
        });
    }

    @Test
    void isTokenExpired_ValidToken_ReturnsFalse() {
        // Given
        String token = jwtService.generateToken(testUser);

        // When
        boolean isExpired = jwtService.isTokenExpired(token);

        // Then
        assertFalse(isExpired);
    }

    @Test
    void isTokenExpired_InvalidToken_ReturnsTrue() {
        // Given
        String invalidToken = "invalid.jwt.token";

        // When
        boolean isExpired = jwtService.isTokenExpired(invalidToken);

        // Then
        assertTrue(isExpired);
    }

    @Test
    void generateToken_AdminUser_ContainsAdminRole() {
        // Given
        testUser.setRole(User.Role.ADMIN);
        
        // When
        String token = jwtService.generateToken(testUser);
        String role = jwtService.getRoleFromToken(token);

        // Then
        assertEquals("ADMIN", role);
    }

    @Test
    void generateToken_DifferentUsers_GenerateDifferentTokens() {
        // Given
        User user1 = new User();
        user1.setId(1L);
        user1.setUsername("user1");
        user1.setEmail("user1@example.com");
        user1.setRole(User.Role.USER);

        User user2 = new User();
        user2.setId(2L);
        user2.setUsername("user2");
        user2.setEmail("user2@example.com");
        user2.setRole(User.Role.USER);

        // When
        String token1 = jwtService.generateToken(user1);
        String token2 = jwtService.generateToken(user2);

        // Then
        assertNotEquals(token1, token2);
        assertEquals("user1", jwtService.getUsernameFromToken(token1));
        assertEquals("user2", jwtService.getUsernameFromToken(token2));
        assertEquals(1L, jwtService.getUserIdFromToken(token1));
        assertEquals(2L, jwtService.getUserIdFromToken(token2));
    }

    @Test
    void validateToken_TokenWithWrongSignature_ReturnsFalse() {
        // Given
        String token = jwtService.generateToken(testUser);
        
        // Create a new JWT service with different secret
        JwtService differentJwtService = new JwtService();
        ReflectionTestUtils.setField(differentJwtService, "jwtSecret", "differentSecretKeyForTestingPurposesOnly");
        ReflectionTestUtils.setField(differentJwtService, "jwtExpiration", 86400000L);

        // When
        boolean isValid = differentJwtService.validateToken(token);

        // Then
        assertFalse(isValid);
    }

    @Test
    void generateToken_ExpiredToken_IsDetectedAsExpired() {
        // Given - Create JWT service with very short expiration
        JwtService shortExpirationJwtService = new JwtService();
        ReflectionTestUtils.setField(shortExpirationJwtService, "jwtSecret", "mySecretKeyForTestingPurposesOnlyThisIsAVeryLongSecretKey");
        ReflectionTestUtils.setField(shortExpirationJwtService, "jwtExpiration", 1L); // 1 millisecond

        String token = shortExpirationJwtService.generateToken(testUser);

        // Wait for token to expire
        try {
            Thread.sleep(10);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        // When
        boolean isExpired = shortExpirationJwtService.isTokenExpired(token);

        // Then
        assertTrue(isExpired);
    }
}