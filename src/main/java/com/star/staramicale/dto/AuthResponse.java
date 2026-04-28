package com.star.staramicale.dto;

public class AuthResponse {

    private String token;
    private long expiresAt;
    private UserResponse user;

    public AuthResponse() {
    }

    public AuthResponse(String token, long expiresAt, UserResponse user) {
        this.token = token;
        this.expiresAt = expiresAt;
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public long getExpiresAt() {
        return expiresAt;
    }

    public UserResponse getUser() {
        return user;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public void setExpiresAt(long expiresAt) {
        this.expiresAt = expiresAt;
    }

    public void setUser(UserResponse user) {
        this.user = user;
    }
}

