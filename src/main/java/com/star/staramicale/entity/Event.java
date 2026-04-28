package com.star.staramicale.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "events")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(length = 120)
    private String category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "image", columnDefinition = "LONGBLOB")
    private byte[] image;

    @Column(name = "image_content_type")
    private String imageContentType;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "images_data", columnDefinition = "LONGTEXT")
    private String imagesData;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "images_content_types", columnDefinition = "LONGTEXT")
    private String imagesContentTypes;

    @Column(nullable = false)
    private Integer totalPlaces;

    @Column(nullable = false)
    private Integer availablePlaces;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(length = 20)
    private String paymentMethod;

    @Column
    private Integer installmentMonths;

    @Column(precision = 10, scale = 2)
    private BigDecimal installmentAmount;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Column
    private LocalDate registrationStartDate;

    @Column
    private LocalDate registrationEndDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user_id")
    private User createdBy;

    public Event() {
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

    public byte[] getImage() {
        return image;
    }

    public String getImageContentType() {
        return imageContentType;
    }

    public String getImagesData() {
        return imagesData;
    }

    public String getImagesContentTypes() {
        return imagesContentTypes;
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

    public User getCreatedBy() {
        return createdBy;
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

    public void setImage(byte[] image) {
        this.image = image;
    }

    public void setImageContentType(String imageContentType) {
        this.imageContentType = imageContentType;
    }

    public void setImagesData(String imagesData) {
        this.imagesData = imagesData;
    }

    public void setImagesContentTypes(String imagesContentTypes) {
        this.imagesContentTypes = imagesContentTypes;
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

    public void setCreatedBy(User createdBy) {
        this.createdBy = createdBy;
    }
}

