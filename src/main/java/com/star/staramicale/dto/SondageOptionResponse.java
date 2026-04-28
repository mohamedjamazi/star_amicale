package com.star.staramicale.dto;

public class SondageOptionResponse {

    private String label;
    private Integer voteCount;

    public SondageOptionResponse() {
    }

    public SondageOptionResponse(String label, Integer voteCount) {
        this.label = label;
        this.voteCount = voteCount;
    }

    public String getLabel() {
        return label;
    }

    public Integer getVoteCount() {
        return voteCount;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public void setVoteCount(Integer voteCount) {
        this.voteCount = voteCount;
    }
}

