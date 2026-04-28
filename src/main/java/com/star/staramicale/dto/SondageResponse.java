package com.star.staramicale.dto;

import java.time.LocalDate;
import java.util.List;

public class SondageResponse {

    private Long id;
    private String title;
    private String question;
    private List<SondageOptionResponse> options;
    private LocalDate startDate;
    private LocalDate endDate;
    private Boolean active;
    private Integer totalVoteCount;
    private Boolean eligible;
    private Boolean hasVoted;
    private Boolean canVote;
    private String selectedOption;

    public SondageResponse() {
    }

    public SondageResponse(Long id, String title, String question,
                          List<SondageOptionResponse> options,
                          LocalDate startDate, LocalDate endDate, Boolean active,
                          Integer totalVoteCount, Boolean eligible, Boolean hasVoted,
                          Boolean canVote, String selectedOption) {
        this.id = id;
        this.title = title;
        this.question = question;
        this.options = options;
        this.startDate = startDate;
        this.endDate = endDate;
        this.active = active;
        this.totalVoteCount = totalVoteCount;
        this.eligible = eligible;
        this.hasVoted = hasVoted;
        this.canVote = canVote;
        this.selectedOption = selectedOption;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getQuestion() {
        return question;
    }

    public List<SondageOptionResponse> getOptions() {
        return options;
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

    public Integer getTotalVoteCount() {
        return totalVoteCount;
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

    public String getSelectedOption() {
        return selectedOption;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setQuestion(String question) {
        this.question = question;
    }

    public void setOptions(List<SondageOptionResponse> options) {
        this.options = options;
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

    public void setTotalVoteCount(Integer totalVoteCount) {
        this.totalVoteCount = totalVoteCount;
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

    public void setSelectedOption(String selectedOption) {
        this.selectedOption = selectedOption;
    }
}

