package com.beam;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "group_messages", indexes = {
    @Index(name = "idx_room_timestamp", columnList = "roomId,timestamp"),
    @Index(name = "idx_sender", columnList = "senderId")
})
public class GroupMessageEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long roomId;

    @Column(nullable = false)
    private Long senderId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MessageType messageType = MessageType.TEXT;

    @Column(length = 1000)
    private String fileUrl;

    @Column(nullable = false)
    private LocalDateTime timestamp = LocalDateTime.now();

    @Column(nullable = false)
    private Integer readCount = 0;

    @Column(nullable = false)
    private Boolean isDeleted = false;

    @Column
    private LocalDateTime deletedAt;

    @Column(name = "edited_at")
    private LocalDateTime editedAt;

    @Column(name = "is_encrypted", nullable = false)
    private Boolean isEncrypted = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "security_type", nullable = false, length = 20)
    private MessageSecurityType securityType = MessageSecurityType.NORMAL;

    // TTL (Time-To-Live) for self-destructing messages
    @Column(name = "ttl_seconds")
    private Long ttlSeconds;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    // Translation metadata
    @Column(name = "source_language", length = 10)
    private String sourceLanguage;

    // Stealth silent message (Telegram-style send without sound)
    @Column(name = "is_silent")
    private Boolean isSilent = false;

    // Scheduled delivery
    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "is_delivered")
    private Boolean isDelivered = true;

    // External imported sender display name (e.g. KakaoTalk migration)
    @Column(name = "sender_name", length = 100)
    private String senderName;

    // View-once ephemeral message (Instagram/Telegram secret view-once)
    @Column(name = "is_view_once")
    private Boolean isViewOnce = false;

    public enum MessageType {
        TEXT,
        IMAGE,
        FILE,
        VOICE,
        VIDEO,
        SYSTEM,
        POLL,
        BILL,
        P2P_FILE
    }

    public GroupMessageEntity() {
    }

    public GroupMessageEntity(Long id, Long roomId, Long senderId, String content, MessageType messageType,
                              String fileUrl, LocalDateTime timestamp, Integer readCount, Boolean isDeleted,
                              LocalDateTime deletedAt) {
        this.id = id;
        this.roomId = roomId;
        this.senderId = senderId;
        this.content = content;
        this.messageType = messageType;
        this.fileUrl = fileUrl;
        this.timestamp = timestamp;
        this.readCount = readCount;
        this.isDeleted = isDeleted;
        this.deletedAt = deletedAt;
    }

    @PrePersist
    public void prePersist() {
        if (this.timestamp == null) {
            this.timestamp = LocalDateTime.now();
        }
        if (this.messageType == null) {
            this.messageType = MessageType.TEXT;
        }
        if (this.readCount == null) {
            this.readCount = 0;
        }
        if (this.isDeleted == null) {
            this.isDeleted = false;
        }
    }

    public void incrementReadCount() {
        this.readCount++;
    }

    // Getters
    public Long getId() {
        return id;
    }

    public Long getRoomId() {
        return roomId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public String getContent() {
        return content;
    }

    public MessageType getMessageType() {
        return messageType;
    }

    public String getFileUrl() {
        return fileUrl;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public Integer getReadCount() {
        return readCount;
    }

    public Boolean getIsDeleted() {
        return isDeleted;
    }

    public LocalDateTime getDeletedAt() {
        return deletedAt;
    }

    // Setters
    public void setId(Long id) {
        this.id = id;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public void setMessageType(MessageType messageType) {
        this.messageType = messageType;
    }

    public void setFileUrl(String fileUrl) {
        this.fileUrl = fileUrl;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public void setReadCount(Integer readCount) {
        this.readCount = readCount;
    }

    public void setIsDeleted(Boolean isDeleted) {
        this.isDeleted = isDeleted;
    }

    public void setDeletedAt(LocalDateTime deletedAt) {
        this.deletedAt = deletedAt;
    }

    public LocalDateTime getEditedAt() {
        return editedAt;
    }

    public void setEditedAt(LocalDateTime editedAt) {
        this.editedAt = editedAt;
    }

    public Boolean getIsEncrypted() {
        return isEncrypted;
    }

    public void setIsEncrypted(Boolean isEncrypted) {
        this.isEncrypted = isEncrypted;
    }

    public MessageSecurityType getSecurityType() {
        return securityType;
    }

    public void setSecurityType(MessageSecurityType securityType) {
        this.securityType = securityType;
    }

    public Long getTtlSeconds() {
        return ttlSeconds;
    }

    public void setTtlSeconds(Long ttlSeconds) {
        this.ttlSeconds = ttlSeconds;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public String getSourceLanguage() {
        return sourceLanguage;
    }

    public void setSourceLanguage(String sourceLanguage) {
        this.sourceLanguage = sourceLanguage;
    }

    public Boolean getIsSilent() {
        return isSilent;
    }

    public void setIsSilent(Boolean isSilent) {
        this.isSilent = isSilent;
    }

    public LocalDateTime getScheduledAt() {
        return scheduledAt;
    }

    public void setScheduledAt(LocalDateTime scheduledAt) {
        this.scheduledAt = scheduledAt;
    }

    public Boolean getIsDelivered() {
        return isDelivered != null ? isDelivered : true;
    }

    public void setIsDelivered(Boolean isDelivered) {
        this.isDelivered = isDelivered;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public Boolean getIsViewOnce() {
        return isViewOnce != null ? isViewOnce : false;
    }

    public void setIsViewOnce(Boolean isViewOnce) {
        this.isViewOnce = isViewOnce;
    }

    // Builder
    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long roomId;
        private Long senderId;
        private String content;
        private MessageType messageType = MessageType.TEXT;
        private String fileUrl;
        private LocalDateTime timestamp = LocalDateTime.now();
        private Integer readCount = 0;
        private Boolean isDeleted = false;
        private LocalDateTime deletedAt;
        private Boolean isEncrypted = false;
        private MessageSecurityType securityType = MessageSecurityType.NORMAL;
        private Long ttlSeconds;
        private LocalDateTime expiresAt;
        private String sourceLanguage;
        private Boolean isSilent = false;
        private LocalDateTime scheduledAt;
        private String senderName;
        private Boolean isViewOnce = false;
        private Boolean isDelivered = true;

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder roomId(Long roomId) {
            this.roomId = roomId;
            return this;
        }

        public Builder senderId(Long senderId) {
            this.senderId = senderId;
            return this;
        }

        public Builder content(String content) {
            this.content = content;
            return this;
        }

        public Builder messageType(MessageType messageType) {
            this.messageType = messageType;
            return this;
        }

        public Builder fileUrl(String fileUrl) {
            this.fileUrl = fileUrl;
            return this;
        }

        public Builder timestamp(LocalDateTime timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public Builder readCount(Integer readCount) {
            this.readCount = readCount;
            return this;
        }

        public Builder isDeleted(Boolean isDeleted) {
            this.isDeleted = isDeleted;
            return this;
        }

        public Builder deletedAt(LocalDateTime deletedAt) {
            this.deletedAt = deletedAt;
            return this;
        }

        public Builder isEncrypted(Boolean isEncrypted) {
            this.isEncrypted = isEncrypted;
            return this;
        }

        public Builder securityType(MessageSecurityType securityType) {
            this.securityType = securityType;
            return this;
        }

        public Builder ttlSeconds(Long ttlSeconds) {
            this.ttlSeconds = ttlSeconds;
            return this;
        }

        public Builder expiresAt(LocalDateTime expiresAt) {
            this.expiresAt = expiresAt;
            return this;
        }

        public Builder sourceLanguage(String sourceLanguage) {
            this.sourceLanguage = sourceLanguage;
            return this;
        }

        public Builder isSilent(Boolean isSilent) {
            this.isSilent = isSilent;
            return this;
        }

        public Builder scheduledAt(LocalDateTime scheduledAt) {
            this.scheduledAt = scheduledAt;
            return this;
        }

        public Builder senderName(String senderName) {
            this.senderName = senderName;
            return this;
        }

        public Builder isViewOnce(Boolean isViewOnce) {
            this.isViewOnce = isViewOnce;
            return this;
        }

        public Builder isDelivered(Boolean isDelivered) {
            this.isDelivered = isDelivered;
            return this;
        }

        public GroupMessageEntity build() {
            GroupMessageEntity entity = new GroupMessageEntity();
            entity.id = this.id;
            entity.roomId = this.roomId;
            entity.senderId = this.senderId;
            entity.content = this.content;
            entity.messageType = this.messageType;
            entity.fileUrl = this.fileUrl;
            entity.timestamp = this.timestamp;
            entity.readCount = this.readCount;
            entity.isDeleted = this.isDeleted;
            entity.deletedAt = this.deletedAt;
            entity.isEncrypted = this.isEncrypted;
            entity.securityType = this.securityType;
            entity.ttlSeconds = this.ttlSeconds;
            entity.expiresAt = this.expiresAt;
            entity.sourceLanguage = this.sourceLanguage;
            entity.isSilent = this.isSilent != null ? this.isSilent : false;
            entity.scheduledAt = this.scheduledAt;
            entity.isDelivered = this.isDelivered != null ? this.isDelivered : true;
            entity.senderName = this.senderName;
            entity.isViewOnce = this.isViewOnce != null ? this.isViewOnce : false;
            return entity;
        }
    }
}
