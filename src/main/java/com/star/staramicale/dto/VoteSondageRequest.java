package com.star.staramicale.dto;

import jakarta.validation.constraints.NotBlank;

public class VoteSondageRequest {

    @NotBlank(message = "Le choix du vote est obligatoire")
    private String selectedOption;

    public VoteSondageRequest() {
    }

    public String getSelectedOption() {
        return selectedOption;
    }

    public void setSelectedOption(String selectedOption) {
        this.selectedOption = selectedOption;
    }
}

