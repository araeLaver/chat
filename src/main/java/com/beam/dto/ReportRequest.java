package com.beam.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ReportRequest {

    private Long reportedUserId;

    private Long messageId;

    @Size(max = 100, message = "방 ID는 100자를 초과할 수 없습니다")
    private String roomId;

    @NotBlank(message = "신고 사유는 필수입니다")
    @Size(max = 50, message = "신고 사유는 50자를 초과할 수 없습니다")
    private String reason; // SPAM, ABUSE, HARASSMENT, INAPPROPRIATE_CONTENT, OTHER

    @Size(max = 1000, message = "상세 내용은 1000자를 초과할 수 없습니다")
    private String description;

    public ReportRequest() {}

    public ReportRequest(Long reportedUserId, Long messageId, String roomId, String reason, String description) {
        this.reportedUserId = reportedUserId;
        this.messageId = messageId;
        this.roomId = roomId;
        this.reason = reason;
        this.description = description;
    }

    public Long getReportedUserId() { return reportedUserId; }
    public void setReportedUserId(Long reportedUserId) { this.reportedUserId = reportedUserId; }

    public Long getMessageId() { return messageId; }
    public void setMessageId(Long messageId) { this.messageId = messageId; }

    public String getRoomId() { return roomId; }
    public void setRoomId(String roomId) { this.roomId = roomId; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
