package com.beam.dto;

import java.util.List;
import java.util.Map;

public class ChatMigrationPreviewResponse {
    private int totalParsed;
    private Map<String, Integer> participants;
    private String startDate;
    private String endDate;
    private String detectedFormat;
    private List<ParsedMessageItem> sampleMessages;

    public static class ParsedMessageItem {
        private String senderName;
        private String content;
        private String timestamp;

        public ParsedMessageItem() {}

        public ParsedMessageItem(String senderName, String content, String timestamp) {
            this.senderName = senderName;
            this.content = content;
            this.timestamp = timestamp;
        }

        public String getSenderName() { return senderName; }
        public void setSenderName(String senderName) { this.senderName = senderName; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }

        public String getTimestamp() { return timestamp; }
        public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
    }

    public ChatMigrationPreviewResponse() {}

    public ChatMigrationPreviewResponse(int totalParsed, Map<String, Integer> participants,
                                       String startDate, String endDate,
                                       String detectedFormat, List<ParsedMessageItem> sampleMessages) {
        this.totalParsed = totalParsed;
        this.participants = participants;
        this.startDate = startDate;
        this.endDate = endDate;
        this.detectedFormat = detectedFormat;
        this.sampleMessages = sampleMessages;
    }

    public int getTotalParsed() { return totalParsed; }
    public void setTotalParsed(int totalParsed) { this.totalParsed = totalParsed; }

    public Map<String, Integer> getParticipants() { return participants; }
    public void setParticipants(Map<String, Integer> participants) { this.participants = participants; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }

    public String getDetectedFormat() { return detectedFormat; }
    public void setDetectedFormat(String detectedFormat) { this.detectedFormat = detectedFormat; }

    public List<ParsedMessageItem> getSampleMessages() { return sampleMessages; }
    public void setSampleMessages(List<ParsedMessageItem> sampleMessages) { this.sampleMessages = sampleMessages; }
}
