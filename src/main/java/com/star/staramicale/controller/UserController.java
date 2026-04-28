package com.star.staramicale.controller;

import com.star.staramicale.dto.UserRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.dto.UserUpdateRequest;
import com.star.staramicale.entity.User;
import com.star.staramicale.service.AccessControlService;
import com.star.staramicale.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@CrossOrigin("*")
public class UserController {

    private final UserService userService;
    private final AccessControlService accessControlService;

    public UserController(UserService userService, AccessControlService accessControlService) {
        this.userService = userService;
        this.accessControlService = accessControlService;
    }

    @PostMapping
    public ResponseEntity<UserResponse> createUser(
            @Valid @RequestBody UserRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireAdminOrSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.createUser(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireAdminOrSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.updateUser(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteUser(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        User authenticatedUser = requireAdminOrSuperAdmin(authorizationHeader);
        Long authenticatedUserId = authenticatedUser.getId();
        userService.deleteUser(id, authenticatedUserId);
        return ResponseEntity.ok("Utilisateur supprime avec succes");
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireAdminOrSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireAdminOrSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.getUserById(id));
    }

    private User requireAdminOrSuperAdmin(String authorizationHeader) {
        return accessControlService.requireAdminOrSuperAdmin(authorizationHeader);
    }
}
