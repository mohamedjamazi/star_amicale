package com.star.staramicale.dto;

import jakarta.validation.constraints.NotNull;

public class ElectionVoteRequest {

    @NotNull(message = "Le candidat est obligatoire")
    private Long candidateId;

    public ElectionVoteRequest() {
    }

    public Long getCandidateId() {
        return candidateId;
    }

    public void setCandidateId(Long candidateId) {
        this.candidateId = candidateId;
    }
}

