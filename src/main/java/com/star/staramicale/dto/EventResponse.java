package com.star.staramicale.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class EventResponse {

    private Long id;
    private String name;
    private String category;
    private String description;
    private Integer totalPlaces;
    private Integer availablePlaces;
    private BigDecimal price;
    private String paymentMethod;
    private Integer installmentMonths;
    private BigDecimal installmentAmount;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDate registrationStartDate;
    private LocalDate registrationEndDate;
    private Long createdByUserId;
    private String createdByMatricule;
    private String createdByEmail;
    private String imageUrl;
    private List<String> imageUrls;

    public EventResponse() {
    }

    public EventResponse(Long id, String name, String category, String description, Integer totalPlaces,
                         Integer availablePlaces, BigDecimal price, String paymentMethod, Integer installmentMonths,
                         BigDecimal installmentAmount,
                         LocalDate startDate, LocalDate endDate,
                         LocalDate registrationStartDate, LocalDate registrationEndDate,
                         Long createdByUserId, String createdByMatricule, String createdByEmail,
                         String imageUrl, List<String> imageUrls) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.description = description;
        this.totalPlaces = totalPlaces;
        this.availablePlaces = availablePlaces;
        this.price = price;
        this.paymentMethod = paymentMethod;
        this.installmentMonths = installmentMonths;
        this.installmentAmount = installmentAmount;
        this.startDate = startDate;
        this.endDate = endDate;
        this.registrationStartDate = registrationStartDate;
        this.registrationEndDate = registrationEndDate;
        this.createdByUserId = createdByUserId;
        this.createdByMatricule = createdByMatricule;
        this.createdByEmail = createdByEmail;
        this.imageUrl = imageUrl;
        this.imageUrls = imageUrls;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public Integer getTotalPlaces() {
        return totalPlaces;
    }

    public Integer getAvailablePlaces() {
        return availablePlaces;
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

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public String getCreatedByMatricule() {
        return createdByMatricule;
    }

    public String getCreatedByEmail() {
        return createdByEmail;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public List<String> getImageUrls() {
        return imageUrls;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public void setTotalPlaces(Integer totalPlaces) {
        this.totalPlaces = totalPlaces;
    }

    public void setAvailablePlaces(Integer availablePlaces) {
        this.availablePlaces = availablePlaces;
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

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
    }

    public void setCreatedByMatricule(String createdByMatricule) {
        this.createdByMatricule = createdByMatricule;
    }

    public void setCreatedByEmail(String createdByEmail) {
        this.createdByEmail = createdByEmail;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public void setImageUrls(List<String> imageUrls) {
        this.imageUrls = imageUrls;
    }
}

