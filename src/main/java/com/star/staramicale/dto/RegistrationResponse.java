package com.star.staramicale.dto;

import com.star.staramicale.entity.RegistrationStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class RegistrationResponse {

    private Long id;
    private Long eventId;
    private String eventName;
    private String eventCreatorEmail;
    private Long userId;
    private String userMatricule;
    private String userEmail;
    private RegistrationStatus status;
    private LocalDateTime registeredAt;
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal price;
    private String paymentMethod;
    private Integer installmentMonths;
    private BigDecimal installmentAmount;

    public RegistrationResponse() {
    }

    public RegistrationResponse(
            Long id,
            Long eventId,
            String eventName,
            String eventCreatorEmail,
            Long userId,
            String userMatricule,
            String userEmail,
            RegistrationStatus status,
            LocalDateTime registeredAt,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal price,
            String paymentMethod,
            Integer installmentMonths,
            BigDecimal installmentAmount
    ) {
        this.id = id;
        this.eventId = eventId;
        this.eventName = eventName;
        this.eventCreatorEmail = eventCreatorEmail;
        this.userId = userId;
        this.userMatricule = userMatricule;
        this.userEmail = userEmail;
        this.status = status;
        this.registeredAt = registeredAt;
        this.startDate = startDate;
        this.endDate = endDate;
        this.price = price;
        this.paymentMethod = paymentMethod;
        this.installmentMonths = installmentMonths;
        this.installmentAmount = installmentAmount;
    }

    public Long getId() {
        return id;
    }

    public Long getEventId() {
        return eventId;
    }

    public String getEventName() {
        return eventName;
    }

    public String getEventCreatorEmail() {
        return eventCreatorEmail;
    }

    public void setEventCreatorEmail(String eventCreatorEmail) {
        this.eventCreatorEmail = eventCreatorEmail;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserMatricule() {
        return userMatricule;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public RegistrationStatus getStatus() {
        return status;
    }

    public LocalDateTime getRegisteredAt() {
        return registeredAt;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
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

    public void setId(Long id) {
        this.id = id;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public void setUserMatricule(String userMatricule) {
        this.userMatricule = userMatricule;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public void setStatus(RegistrationStatus status) {
        this.status = status;
    }

    public void setRegisteredAt(LocalDateTime registeredAt) {
        this.registeredAt = registeredAt;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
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
}
