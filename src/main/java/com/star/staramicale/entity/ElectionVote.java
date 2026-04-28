package com.star.staramicale.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "election_votes",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"election_id", "user_id"})
        }
)
public class ElectionVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "election_id", nullable = false)
    private Election election;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_id", nullable = false)
    private User candidate;

    @Column(name = "voted_at", nullable = false)
    private LocalDateTime votedAt;

    public ElectionVote() {
    }

    public Long getId() {
        return id;
    }

    public Election getElection() {
        return election;
    }

    public User getUser() {
        return user;
    }

    public LocalDateTime getVotedAt() {
        return votedAt;
    }

    public User getCandidate() {
        return candidate;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setElection(Election election) {
        this.election = election;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public void setCandidate(User candidate) {
        this.candidate = candidate;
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

