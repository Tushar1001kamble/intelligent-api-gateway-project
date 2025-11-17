package com.userservice.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.userservice.dto.*;
import com.userservice.exception.UserAlreadyExistsException;
import com.userservice.exception.UserNotFoundException;
import com.userservice.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserService userService;

    @Autowired
    private ObjectMapper objectMapper;

    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;
    private AuthResponse authResponse;
    private UserProfileResponse userProfileResponse;
    private TokenValidationRequest tokenValidationRequest;
    private TokenValidationResponse tokenValidationResponse;

    @BeforeEach
    void setUp() {
        registerRequest = new RegisterRequest("testuser", "test@example.com", "password123");
        loginRequest = new LoginRequest("testuser", "password123");
        
        authResponse = new AuthResponse(
            "jwt-token",
            1L,
            "testuser",
            "test@example.com",
            "USER"
        );

        userProfileResponse = new UserProfileResponse(
            1L,
            "testuser",
            "test@example.com",
            "USER",
            LocalDateTime.now()
        );

        tokenValidationRequest = new TokenValidationRequest("jwt-token");
        tokenValidationResponse = new TokenValidationResponse(true, 1L, "testuser", "USER");
    }

    @Test
    void register_Success() throws Exception {
        // Given
        when(userService.registerUser(any(RegisterRequest.class))).thenReturn(authResponse);

        // When & Then
        mockMvc.perform(post("/api/users/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.email").value("test@example.com"))
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void register_InvalidInput_ReturnsBadRequest() throws Exception {
        // Given
        RegisterRequest invalidRequest = new RegisterRequest("", "invalid-email", "123");

        // When & Then
        mockMvc.perform(post("/api/users/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_UserAlreadyExists_ReturnsConflict() throws Exception {
        // Given
        when(userService.registerUser(any(RegisterRequest.class)))
            .thenThrow(new UserAlreadyExistsException("Username already exists"));

        // When & Then
        mockMvc.perform(post("/api/users/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Username already exists"));
    }

    @Test
    void register_MissingUsername_ReturnsBadRequest() throws Exception {
        // Given
        RegisterRequest invalidRequest = new RegisterRequest(null, "test@example.com", "password123");

        // When & Then
        mockMvc.perform(post("/api/users/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_ShortPassword_ReturnsBadRequest() throws Exception {
        // Given
        RegisterRequest invalidRequest = new RegisterRequest("testuser", "test@example.com", "123");

        // When & Then
        mockMvc.perform(post("/api/users/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void login_Success() throws Exception {
        // Given
        when(userService.loginUser(any(LoginRequest.class))).thenReturn(authResponse);

        // When & Then
        mockMvc.perform(post("/api/users/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.email").value("test@example.com"))
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void login_InvalidCredentials_ReturnsNotFound() throws Exception {
        // Given
        when(userService.loginUser(any(LoginRequest.class)))
            .thenThrow(new UserNotFoundException("Invalid username or password"));

        // When & Then
        mockMvc.perform(post("/api/users/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Invalid username or password"));
    }

    @Test
    void login_MissingPassword_ReturnsBadRequest() throws Exception {
        // Given
        LoginRequest invalidRequest = new LoginRequest("testuser", null);

        // When & Then
        mockMvc.perform(post("/api/users/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getProfile_Success() throws Exception {
        // Given
        when(userService.getUserProfile(anyLong())).thenReturn(userProfileResponse);

        // When & Then
        mockMvc.perform(get("/api/users/profile/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.email").value("test@example.com"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void getProfile_UserNotFound_ReturnsNotFound() throws Exception {
        // Given
        when(userService.getUserProfile(anyLong()))
            .thenThrow(new UserNotFoundException("User not found"));

        // When & Then
        mockMvc.perform(get("/api/users/profile/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("User not found"));
    }

    @Test
    void getProfileByUsername_Success() throws Exception {
        // Given
        when(userService.getUserProfileByUsername(anyString())).thenReturn(userProfileResponse);

        // When & Then
        mockMvc.perform(get("/api/users/profile")
                .param("username", "testuser"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.email").value("test@example.com"))
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void getProfileByUsername_UserNotFound_ReturnsNotFound() throws Exception {
        // Given
        when(userService.getUserProfileByUsername(anyString()))
            .thenThrow(new UserNotFoundException("User not found"));

        // When & Then
        mockMvc.perform(get("/api/users/profile")
                .param("username", "nonexistent"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("User not found"));
    }

    @Test
    void validateToken_ValidToken_ReturnsOk() throws Exception {
        // Given
        when(userService.validateToken(anyString())).thenReturn(tokenValidationResponse);

        // When & Then
        mockMvc.perform(post("/api/users/validate-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(tokenValidationRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.userId").value(1L))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void validateToken_InvalidToken_ReturnsUnauthorized() throws Exception {
        // Given
        TokenValidationResponse invalidResponse = new TokenValidationResponse(false, "Invalid token");
        when(userService.validateToken(anyString())).thenReturn(invalidResponse);

        // When & Then
        mockMvc.perform(post("/api/users/validate-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(tokenValidationRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.valid").value(false))
                .andExpect(jsonPath("$.message").value("Invalid token"));
    }

    @Test
    void validateToken_MissingToken_ReturnsBadRequest() throws Exception {
        // Given
        TokenValidationRequest invalidRequest = new TokenValidationRequest(null);

        // When & Then
        mockMvc.perform(post("/api/users/validate-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void validateToken_EmptyToken_ReturnsBadRequest() throws Exception {
        // Given
        TokenValidationRequest invalidRequest = new TokenValidationRequest("");

        // When & Then
        mockMvc.perform(post("/api/users/validate-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void health_ReturnsOk() throws Exception {
        // When & Then
        mockMvc.perform(get("/api/users/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("User Service is healthy"));
    }
}