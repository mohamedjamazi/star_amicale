package com.star.staramicale.service;

public interface PasswordService {

    String hash(String rawPassword);

    boolean matches(String rawPassword, String storedPassword);

    boolean needsRehash(String storedPassword);
}
