package com.star.staramicale.dto;

import java.util.ArrayList;
import java.util.List;

public class RegistrationImportResultResponse {

    private Long eventId;
    private String eventName;
    private Integer processedRows;
    private Integer importedCount;
    private Integer skippedCount;
    private List<String> messages = new ArrayList<>();

    public RegistrationImportResultResponse() {
    }

    public RegistrationImportResultResponse(
            Long eventId,
            String eventName,
            Integer processedRows,
            Integer importedCount,
            Integer skippedCount,
            List<String> messages
    ) {
        this.eventId = eventId;
        this.eventName = eventName;
        this.processedRows = processedRows;
        this.importedCount = importedCount;
        this.skippedCount = skippedCount;
        this.messages = messages;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getEventName() {
        return eventName;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public Integer getProcessedRows() {
        return processedRows;
    }

    public void setProcessedRows(Integer processedRows) {
        this.processedRows = processedRows;
    }

    public Integer getImportedCount() {
        return importedCount;
    }

    public void setImportedCount(Integer importedCount) {
        this.importedCount = importedCount;
    }

    public Integer getSkippedCount() {
        return skippedCount;
    }

    public void setSkippedCount(Integer skippedCount) {
        this.skippedCount = skippedCount;
    }

    public List<String> getMessages() {
        return messages;
    }

    public void setMessages(List<String> messages) {
        this.messages = messages;
    }
}

