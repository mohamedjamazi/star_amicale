package com.star.staramicale.dto;

import jakarta.validation.constraints.NotBlank;

public class LoginRequest {

    @NotBlank(message = "Le matricule est obligatoire")
    private String matricule;

    @NotBlank(message = "Le mot de passe est obligatoire")
    private String password;

    public LoginRequest() {
    }

    public String getMatricule() {
        return matricule;
    }

    public String getPassword() {
        return password;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}

