package com.star.staramicale.dto;

import jakarta.validation.constraints.NotBlank;

public class RegistrationCancelRequest {

    @NotBlank(message = "Le motif d'annulation est obligatoire")
    private String reason;

    public RegistrationCancelRequest() {
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
