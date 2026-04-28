package com.star.staramicale.dto;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class ElectionResponse {

    private Long id;
    private String title;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private Boolean active;
    private Integer voteCount;
    private Boolean eligible;
    private Boolean hasVoted;
    private Boolean canVote;
    private List<ElectionMemberResponse> members = new ArrayList<>();

    public ElectionResponse() {
    }

    public ElectionResponse(Long id, String title, String description, LocalDate startDate, LocalDate endDate,
                            Boolean active, Integer voteCount, Boolean eligible, Boolean hasVoted,
                            Boolean canVote, List<ElectionMemberResponse> members) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.startDate = startDate;
        this.endDate = endDate;
        this.active = active;
        this.voteCount = voteCount;
        this.eligible = eligible;
        this.hasVoted = hasVoted;
        this.canVote = canVote;
        this.members = members;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public Boolean getActive() {
        return active;
    }

    public Integer getVoteCount() {
        return voteCount;
    }

    public Boolean getEligible() {
        return eligible;
    }

    public Boolean getHasVoted() {
        return hasVoted;
    }

    public Boolean getCanVote() {
        return canVote;
    }

    public List<ElectionMemberResponse> getMembers() {
        return members;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public void setVoteCount(Integer voteCount) {
        this.voteCount = voteCount;
    }

    public void setEligible(Boolean eligible) {
        this.eligible = eligible;
    }

    public void setHasVoted(Boolean hasVoted) {
        this.hasVoted = hasVoted;
    }

    public void setCanVote(Boolean canVote) {
        this.canVote = canVote;
    }

    public void setMembers(List<ElectionMemberResponse> members) {
        this.members = members;
    }
}

