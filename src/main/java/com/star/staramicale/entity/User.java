package com.star.staramicale.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Entity
@Table(
        name = "users",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "matricule"),
                @UniqueConstraint(columnNames = "email")
        }
)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String matricule;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 150)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private com.star.staramicale.entity.UserRole role;

    @Column(name = "user_permission", length = 255)
    private String userPermission;

    public User() {
    }

    public User(Long id, String matricule, String password, String email, com.star.staramicale.entity.UserRole role, Set<com.star.staramicale.entity.UserPermission> userPermissions) {
        this.id = id;
        this.matricule = matricule;
        this.password = password;
        this.email = email;
        this.role = role;
        setUserPermissions(userPermissions);
    }

    public Long getId() {
        return id;
    }

    public String getMatricule() {
        return matricule;
    }

    public String getPassword() {
        return password;
    }

    public String getEmail() {
        return email;
    }

    public com.star.staramicale.entity.UserRole getRole() {
        return role;
    }

    @Transient
    public Set<com.star.staramicale.entity.UserPermission> getUserPermissions() {
        if (userPermission == null || userPermission.isBlank()) {
            return new LinkedHashSet<>();
        }

        return Arrays.stream(userPermission.split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .map(com.star.staramicale.entity.UserPermission::valueOf)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setRole(com.star.staramicale.entity.UserRole role) {
        this.role = role;
    }

    public void setUserPermissions(Set<com.star.staramicale.entity.UserPermission> userPermissions) {
        if (userPermissions == null || userPermissions.isEmpty()) {
            this.userPermission = null;
            return;
        }

        this.userPermission = userPermissions.stream()
                .map(Enum::name)
                .distinct()
                .collect(Collectors.joining(","));
    }
}

