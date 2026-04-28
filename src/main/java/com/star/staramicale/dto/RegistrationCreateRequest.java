package com.star.staramicale.dto;

import jakarta.validation.constraints.NotBlank;

public class RegistrationCreateRequest {

    @NotBlank(message = "Le mode de paiement est obligatoire")
    private String paymentMethod;

    public RegistrationCreateRequest() {
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
}
