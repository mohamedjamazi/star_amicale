package com.star.staramicale.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public class EventRequest {

    @NotBlank(message = "Le nom de l evenement est obligatoire")
    private String name;

    @NotBlank(message = "La categorie est obligatoire")
    private String category;

    @NotBlank(message = "La description est obligatoire")
    private String description;

    @NotNull(message = "Le nombre total de places est obligatoire")
    @Min(value = 1, message = "Le nombre total de places doit etre superieur a 0")
    private Integer totalPlaces;

    @NotNull(message = "Le prix est obligatoire")
    @DecimalMin(value = "0.0", inclusive = true, message = "Le prix doit etre positif ou nul")
    private BigDecimal price;

    @NotBlank(message = "Le mode de paiement est obligatoire")
    private String paymentMethod;

    @Min(value = 1, message = "Le nombre de mois doit etre superieur a 0")
    private Integer installmentMonths;

    @DecimalMin(value = "0.0", inclusive = false, message = "Le montant de chaque echeance doit etre superieur a 0")
    private BigDecimal installmentAmount;

    @NotNull(message = "La date de debut est obligatoire")
    private LocalDate startDate;

    @NotNull(message = "La date de fin est obligatoire")
    private LocalDate endDate;

    @NotNull(message = "La date de debut d inscription est obligatoire")
    private LocalDate registrationStartDate;

    @NotNull(message = "La date de fin d inscription est obligatoire")
    private LocalDate registrationEndDate;

    public EventRequest() {
    }

    public String getName() {
        return name;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public Integer getTotalPlaces() {
        return totalPlaces;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public Integer getInstallmentMonths() {
        return installmentMonths;
    }

    public BigDecimal getInstallmentAmount() {
        return installmentAmount;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public LocalDate getRegistrationStartDate() {
        return registrationStartDate;
    }

    public LocalDate getRegistrationEndDate() {
        return registrationEndDate;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setTotalPlaces(Integer totalPlaces) {
        this.totalPlaces = totalPlaces;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public void setInstallmentMonths(Integer installmentMonths) {
        this.installmentMonths = installmentMonths;
    }

    public void setInstallmentAmount(BigDecimal installmentAmount) {
        this.installmentAmount = installmentAmount;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public void setRegistrationStartDate(LocalDate registrationStartDate) {
        this.registrationStartDate = registrationStartDate;
    }

    public void setRegistrationEndDate(LocalDate registrationEndDate) {
        this.registrationEndDate = registrationEndDate;
    }
}

