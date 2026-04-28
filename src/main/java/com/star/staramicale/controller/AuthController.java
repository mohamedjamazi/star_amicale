package com.star.staramicale.controller;

import com.star.staramicale.dto.AuthResponse;
import com.star.staramicale.dto.ForgotPasswordRequest;
import com.star.staramicale.dto.LoginRequest;
import com.star.staramicale.dto.ProfileUpdateRequest;
import com.star.staramicale.dto.ResetPasswordRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin("*")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }


    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentProfile(@RequestHeader("Authorization") String authorizationHeader) {
        return ResponseEntity.ok(authService.getCurrentProfile(authorizationHeader));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentProfile(
            @RequestHeader("Authorization") String authorizationHeader,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(authService.updateCurrentProfile(authorizationHeader, request));
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout(@RequestHeader("Authorization") String authorizationHeader) {
        authService.logout(authorizationHeader);
        return ResponseEntity.ok("Deconnexion effectuee avec succes");
    }
}

