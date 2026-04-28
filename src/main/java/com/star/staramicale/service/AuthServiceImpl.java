package com.star.staramicale.service;

import com.star.staramicale.dto.AuthResponse;
import com.star.staramicale.dto.ForgotPasswordRequest;
import com.star.staramicale.dto.LoginRequest;
import com.star.staramicale.dto.ProfileUpdateRequest;
import com.star.staramicale.dto.ResetPasswordRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.entity.User;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.exception.UnauthorizedException;
import com.star.staramicale.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final long RESET_TOKEN_DURATION_SECONDS = 60L * 30L;

    private final Map<String, Instant> invalidatedTokens = new ConcurrentHashMap<>();
    private final Map<String, PasswordResetInfo> passwordResets = new ConcurrentHashMap<>();
    private final UserRepository userRepository;
    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordService passwordService;

    public AuthServiceImpl(
            UserRepository userRepository,
            UserService userService,
            JwtService jwtService,
            PasswordService passwordService
    ) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.jwtService = jwtService;
        this.passwordService = passwordService;
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByMatricule(request.getMatricule().trim())
                .orElseThrow(() -> new UnauthorizedException("Matricule ou mot de passe invalide"));

        String rawPassword = request.getPassword().trim();
        if (!passwordService.matches(rawPassword, user.getPassword())) {
            throw new UnauthorizedException("Matricule ou mot de passe invalide");
        }

        String token = jwtService.generateToken(user);
        long expiresAt = jwtService.extractExpiration(token).toEpochMilli();

        return new AuthResponse(token, expiresAt, userService.getProfileById(user.getId()));
    }

    @Override
    public UserResponse getCurrentProfile(String authorizationHeader) {
        User user = resolveAuthenticatedUser(authorizationHeader);
        return userService.getProfileById(user.getId());
    }

    @Override
    public UserResponse updateCurrentProfile(String authorizationHeader, ProfileUpdateRequest request) {
        User user = resolveAuthenticatedUser(authorizationHeader);
        return userService.updateOwnProfile(user.getId(), request);
    }

    @Override
    public void requestPasswordReset(ForgotPasswordRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        userRepository.findByEmail(normalizedEmail).ifPresent(user -> {
            String token = UUID.randomUUID().toString();
            Instant expiresAt = Instant.now().plusSeconds(RESET_TOKEN_DURATION_SECONDS);
            passwordResets.put(token, new PasswordResetInfo(user.getId(), expiresAt));
        });
    }

    @Override
    public void resetPassword(ResetPasswordRequest request) {
        String token = request.getToken().trim();
        PasswordResetInfo resetInfo = passwordResets.get(token);

        if (resetInfo == null || Instant.now().isAfter(resetInfo.expiresAt())) {
            passwordResets.remove(token);
            throw new UnauthorizedException("Le lien de reinitialisation est invalide ou expire");
        }

        User user = userRepository.findById(resetInfo.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        user.setPassword(passwordService.hash(request.getNewPassword().trim()));
        userRepository.save(user);
        passwordResets.remove(token);
    }

    @Override
    public void logout(String authorizationHeader) {
        String token = extractToken(authorizationHeader);
        invalidatedTokens.put(token, jwtService.extractExpiration(token));
    }

    @Override
    public User getAuthenticatedUser(String authorizationHeader) {
        return resolveAuthenticatedUser(authorizationHeader);
    }

    private User resolveAuthenticatedUser(String authorizationHeader) {
        String token = extractToken(authorizationHeader);
        cleanupInvalidatedTokens();

        if (invalidatedTokens.containsKey(token)) {
            throw new UnauthorizedException("Session invalide ou expiree");
        }

        if (!jwtService.isTokenValid(token)) {
            throw new UnauthorizedException("Session invalide ou expiree");
        }

        Long userId = jwtService.extractUserId(token);
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
    }

    private String extractToken(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith(BEARER_PREFIX)) {
            throw new UnauthorizedException("Token d'authentification manquant");
        }

        String token = authorizationHeader.substring(BEARER_PREFIX.length()).trim();
        if (token.isEmpty()) {
            throw new UnauthorizedException("Token d'authentification manquant");
        }

        return token;
    }

    private void cleanupInvalidatedTokens() {
        Instant now = Instant.now();
        invalidatedTokens.entrySet().removeIf(entry -> now.isAfter(entry.getValue()));
    }

    private record PasswordResetInfo(Long userId, Instant expiresAt) {
    }
}

