package com.userservice.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;

class PasswordSecurityTest {

    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
    }

    @Test
    void encodePassword_Success() {
        // Given
        String rawPassword = "password123";

        // When
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // Then
        assertNotNull(encodedPassword);
        assertNotEquals(rawPassword, encodedPassword);
        assertTrue(encodedPassword.startsWith("$2a$") || encodedPassword.startsWith("$2b$") || encodedPassword.startsWith("$2y$"));
        assertTrue(encodedPassword.length() >= 60); // BCrypt hashes are typically 60 characters
    }

    @Test
    void encodePassword_SamePasswordTwice_GeneratesDifferentHashes() {
        // Given
        String rawPassword = "password123";

        // When
        String encodedPassword1 = passwordEncoder.encode(rawPassword);
        String encodedPassword2 = passwordEncoder.encode(rawPassword);

        // Then
        assertNotEquals(encodedPassword1, encodedPassword2);
        assertTrue(passwordEncoder.matches(rawPassword, encodedPassword1));
        assertTrue(passwordEncoder.matches(rawPassword, encodedPassword2));
    }

    @Test
    void matchesPassword_CorrectPassword_ReturnsTrue() {
        // Given
        String rawPassword = "password123";
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // When
        boolean matches = passwordEncoder.matches(rawPassword, encodedPassword);

        // Then
        assertTrue(matches);
    }

    @Test
    void matchesPassword_IncorrectPassword_ReturnsFalse() {
        // Given
        String rawPassword = "password123";
        String wrongPassword = "wrongpassword";
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // When
        boolean matches = passwordEncoder.matches(wrongPassword, encodedPassword);

        // Then
        assertFalse(matches);
    }

    @Test
    void matchesPassword_EmptyPassword_ReturnsFalse() {
        // Given
        String rawPassword = "password123";
        String emptyPassword = "";
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // When
        boolean matches = passwordEncoder.matches(emptyPassword, encodedPassword);

        // Then
        assertFalse(matches);
    }

    @Test
    void matchesPassword_NullPassword_ReturnsFalse() {
        // Given
        String rawPassword = "password123";
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // When
        boolean matches = passwordEncoder.matches(null, encodedPassword);

        // Then
        assertFalse(matches);
    }

    @Test
    void encodePassword_EmptyPassword_EncodesSuccessfully() {
        // Given
        String emptyPassword = "";

        // When
        String encodedPassword = passwordEncoder.encode(emptyPassword);

        // Then
        assertNotNull(encodedPassword);
        assertTrue(passwordEncoder.matches(emptyPassword, encodedPassword));
    }

    @Test
    void encodePassword_LongPassword_EncodesSuccessfully() {
        // Given
        String longPassword = "a".repeat(1000); // Very long password

        // When
        String encodedPassword = passwordEncoder.encode(longPassword);

        // Then
        assertNotNull(encodedPassword);
        assertTrue(passwordEncoder.matches(longPassword, encodedPassword));
    }

    @Test
    void encodePassword_SpecialCharacters_EncodesSuccessfully() {
        // Given
        String specialPassword = "p@ssw0rd!#$%^&*()_+-=[]{}|;':\",./<>?";

        // When
        String encodedPassword = passwordEncoder.encode(specialPassword);

        // Then
        assertNotNull(encodedPassword);
        assertTrue(passwordEncoder.matches(specialPassword, encodedPassword));
    }

    @Test
    void encodePassword_UnicodeCharacters_EncodesSuccessfully() {
        // Given
        String unicodePassword = "pássw0rd中文🔒";

        // When
        String encodedPassword = passwordEncoder.encode(unicodePassword);

        // Then
        assertNotNull(encodedPassword);
        assertTrue(passwordEncoder.matches(unicodePassword, encodedPassword));
    }

    @Test
    void matchesPassword_CaseSensitive_ReturnsFalse() {
        // Given
        String rawPassword = "Password123";
        String differentCasePassword = "password123";
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // When
        boolean matches = passwordEncoder.matches(differentCasePassword, encodedPassword);

        // Then
        assertFalse(matches);
    }

    @Test
    void encodePassword_Performance_CompletesInReasonableTime() {
        // Given
        String password = "password123";
        long startTime = System.currentTimeMillis();

        // When
        String encodedPassword = passwordEncoder.encode(password);
        long endTime = System.currentTimeMillis();

        // Then
        assertNotNull(encodedPassword);
        long duration = endTime - startTime;
        assertTrue(duration < 1000, "Password encoding should complete within 1 second, took: " + duration + "ms");
    }

    @Test
    void matchesPassword_Performance_CompletesInReasonableTime() {
        // Given
        String password = "password123";
        String encodedPassword = passwordEncoder.encode(password);
        long startTime = System.currentTimeMillis();

        // When
        boolean matches = passwordEncoder.matches(password, encodedPassword);
        long endTime = System.currentTimeMillis();

        // Then
        assertTrue(matches);
        long duration = endTime - startTime;
        assertTrue(duration < 1000, "Password matching should complete within 1 second, took: " + duration + "ms");
    }
}