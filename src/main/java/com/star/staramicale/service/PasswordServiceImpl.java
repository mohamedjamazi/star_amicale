package com.star.staramicale.service;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class PasswordServiceImpl implements PasswordService {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Override
    public String hash(String rawPassword) {
        return passwordEncoder.encode(rawPassword.trim());
    }

    @Override
    public boolean matches(String rawPassword, String storedPassword) {
        if (storedPassword == null || storedPassword.isBlank()) {
            return false;
        }

        String normalizedRawPassword = rawPassword == null ? "" : rawPassword.trim();
        return isBcryptHash(storedPassword)
                && passwordEncoder.matches(normalizedRawPassword, storedPassword);
    }

    @Override
    public boolean needsRehash(String storedPassword) {
        return !isBcryptHash(storedPassword);
    }

    private boolean isBcryptHash(String value) {
        return value != null
                && (value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$"));
    }
}
