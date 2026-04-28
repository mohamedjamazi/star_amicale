package com.star.staramicale.dto;

public class ElectionMemberResponse {

    private Long id;
    private String matricule;
    private String email;
    private Integer voteCount;

    public ElectionMemberResponse() {
    }

    public ElectionMemberResponse(Long id, String matricule, String email, Integer voteCount) {
        this.id = id;
        this.matricule = matricule;
        this.email = email;
        this.voteCount = voteCount;
    }

    public Long getId() {
        return id;
    }

    public String getMatricule() {
        return matricule;
    }

    public String getEmail() {
        return email;
    }

    public Integer getVoteCount() {
        return voteCount;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setVoteCount(Integer voteCount) {
        this.voteCount = voteCount;
    }
}

