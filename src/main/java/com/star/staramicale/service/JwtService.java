package com.star.staramicale.service;

import com.star.staramicale.entity.User;

import java.time.Instant;

public interface JwtService {

    String generateToken(User user);

    boolean isTokenValid(String token);

    Long extractUserId(String token);

    Instant extractExpiration(String token);
}
