package com.beam;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * 신고(Report) 엔티티
 * App Store 및 Google Play의 UGC(User Generated Content) 규정 준수 필수 모델
 */
@Entity
@Table(name = "reports", indexes = {
    @Index(name = "idx_report_reporter", columnList = "reporter_id"),
    @Index(name = "idx_report_reported_user", columnList = "reported_user_id"),
    @Index(name = "idx_report_status", columnList = "status")
})
public class ReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reporter_id", nullable = false)
    private Long reporterId;

    @Column(name = "reported_user_id")
    private Long reportedUserId;

    @Column(name = "message_id")
    private Long messageId;

    @Column(name = "room_id", length = 100)
    private String roomId;

    @Column(name = "reason", nullable = false, length = 50)
    private String reason; // SPAM, ABUSE, HARASSMENT, INAPPROPRIATE_CONTENT, OTHER

    @Column(name = "description", length = 1000)
    private String description;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "PENDING"; // PENDING, REVIEWED, RESOLVED, DISMISSED

    @Column(name = "action_taken", length = 50)
    private String actionTaken = "NONE"; // NONE, WARNED, SUSPENDED, BANNED, CONTENT_REMOVED

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    public ReportEntity() {}

    public ReportEntity(Long reporterId, Long reportedUserId, Long messageId, String roomId, String reason, String description) {
        this.reporterId = reporterId;
        this.reportedUserId = reportedUserId;
        this.messageId = messageId;
        this.roomId = roomId;
        this.reason = reason;
        this.description = description;
        this.status = "PENDING";
        this.actionTaken = "NONE";
    }

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
        if (this.actionTaken == null) this.actionTaken = "NONE";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getReporterId() { return reporterId; }
    public void setReporterId(Long reporterId) { this.reporterId = reporterId; }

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

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getActionTaken() { return actionTaken; }
    public void setActionTaken(String actionTaken) { this.actionTaken = actionTaken; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
