package com.star.staramicale.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "votes_sondage",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"sondage_id", "user_id"})
        }
)
public class VoteSondage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sondage_id", nullable = false)
    private Long sondageId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "selected_option", nullable = false)
    private String selectedOption;

    @Column(name = "voted_at", nullable = false)
    private LocalDateTime votedAt;

    public VoteSondage() {
    }

    public Long getId() {
        return id;
    }

    public Long getSondageId() {
        return sondageId;
    }

    public Long getUserId() {
        return userId;
    }

    public String getSelectedOption() {
        return selectedOption;
    }

    public LocalDateTime getVotedAt() {
        return votedAt;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setSondageId(Long sondageId) {
        this.sondageId = sondageId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public void setSelectedOption(String selectedOption) {
        this.selectedOption = selectedOption;
    }

    public void setVotedAt(LocalDateTime votedAt) {
        this.votedAt = votedAt;
    }

    @PrePersist
    public void prePersist() {
        if (votedAt == null) {
            votedAt = LocalDateTime.now();
        }
    }
}

