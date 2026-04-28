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
@RequestMapping("/api/admins")
@CrossOrigin("*")
public class AdminController {

    private final UserService userService;
    private final AccessControlService accessControlService;

    public AdminController(UserService userService, AccessControlService accessControlService) {
        this.userService = userService;
        this.accessControlService = accessControlService;
    }

    @PostMapping
    public ResponseEntity<UserResponse> createAdmin(
            @Valid @RequestBody UserRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.createAdmin(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateAdmin(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.updateAdmin(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteAdmin(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        User authenticatedUser = requireSuperAdmin(authorizationHeader);
        Long authenticatedUserId = authenticatedUser.getId();
        userService.deleteAdmin(id, authenticatedUserId);
        return ResponseEntity.ok("Admin supprime avec succes");
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllAdmins(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.getAdminUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getAdminById(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSuperAdmin(authorizationHeader);
        return ResponseEntity.ok(userService.getAdminById(id));
    }

    private User requireSuperAdmin(String authorizationHeader) {
        return accessControlService.requireSuperAdmin(authorizationHeader);
    }
}
