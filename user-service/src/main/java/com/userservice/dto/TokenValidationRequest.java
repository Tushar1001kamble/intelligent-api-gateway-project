package com.userservice.dto;

import jakarta.validation.constraints.NotBlank;

public class TokenValidationRequest {
    
    @NotBlank(message = "Token is required")
    private String token;
    
    // Constructors
    public TokenValidationRequest() {}
    
    public TokenValidationRequest(String token) {
        this.token = token;
    }
    
    // Getters and Setters
    public String getToken() {
        return token;
    }
    
    public void setToken(String token) {
        this.token = token;
    }
}