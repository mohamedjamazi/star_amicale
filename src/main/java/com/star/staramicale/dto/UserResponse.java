package com.star.staramicale.dto;

import com.star.staramicale.entity.UserRole;
import com.star.staramicale.entity.UserPermission;

import java.util.Set;

public class UserResponse {

    private Long id;
    private String matricule;
    private String email;
    private UserRole role;
    private Set<UserPermission> userPermissions;

    public UserResponse() {
    }

    public UserResponse(Long id, String matricule, String email, UserRole role, Set<UserPermission> userPermissions) {
        this.id = id;
        this.matricule = matricule;
        this.email = email;
        this.role = role;
        this.userPermissions = userPermissions;
    }

    public Long getId() {
        return id;
    }

    public String getMatricule() {
        return matricule;
    }

    public String getEmail() {
        return email;
    }

    public UserRole getRole() {
        return role;
    }

    public Set<UserPermission> getUserPermissions() {
        return userPermissions;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public void setUserPermissions(Set<UserPermission> userPermissions) {
        this.userPermissions = userPermissions;
    }
}

