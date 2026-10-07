package com.beam.dto;

import jakarta.validation.constraints.*;

/**
 * Create Room Request DTO
 *
 * @since 1.2.0
 */
public class CreateRoomRequest {

    @NotBlank(message = "방 이름은 필수입니다")
    @Size(min = 2, max = 50, message = "방 이름은 2-50자 사이여야 합니다")
    private String roomName;

    @Size(max = 200, message = "설명은 200자를 초과할 수 없습니다")
    private String description;

    @Pattern(regexp = "PUBLIC|PRIVATE|SECRET|CHANNEL", message = "방 타입은 PUBLIC, PRIVATE, SECRET, CHANNEL 중 하나여야 합니다")
    private String roomType = "PUBLIC";

    @Min(value = 1, message = "최소 인원은 1명입니다")
    @Max(value = 100000, message = "최대 인원은 100,000명입니다")
    private Integer maxMembers = 1000;

    @Size(max = 50, message = "핸들은 50자를 초과할 수 없습니다")
    private String handle;

    private Boolean disableForwarding = false;

    public CreateRoomRequest() {
    }

    // Getters
    public String getRoomName() {
        return roomName;
    }

    public String getDescription() {
        return description;
    }

    public String getRoomType() {
        return roomType;
    }

    public Integer getMaxMembers() {
        return maxMembers;
    }

    public String getHandle() {
        return handle;
    }

    public Boolean getDisableForwarding() {
        return disableForwarding != null ? disableForwarding : false;
    }

    // Setters
    public void setRoomName(String roomName) {
        this.roomName = roomName;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setRoomType(String roomType) {
        this.roomType = roomType;
    }

    public void setMaxMembers(Integer maxMembers) {
        this.maxMembers = maxMembers;
    }

    public void setHandle(String handle) {
        this.handle = handle;
    }

    public void setDisableForwarding(Boolean disableForwarding) {
        this.disableForwarding = disableForwarding;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        CreateRoomRequest that = (CreateRoomRequest) o;
        return java.util.Objects.equals(roomName, that.roomName) &&
               java.util.Objects.equals(description, that.description) &&
               java.util.Objects.equals(roomType, that.roomType) &&
               java.util.Objects.equals(maxMembers, that.maxMembers);
    }

    @Override
    public int hashCode() {
        return java.util.Objects.hash(roomName, description, roomType, maxMembers);
    }

    @Override
    public String toString() {
        return "CreateRoomRequest{" +
               "roomName='" + roomName + '\'' +
               ", description='" + description + '\'' +
               ", roomType='" + roomType + '\'' +
               ", maxMembers=" + maxMembers +
               '}';
    }
}
