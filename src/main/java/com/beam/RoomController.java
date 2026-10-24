package com.beam;

import com.beam.dto.*;
import com.beam.util.AuthUtil;
import com.beam.util.ResponseHelper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Room Controller
 *
 * <p>Manages group chat rooms including creation, members, and messages.
 *
 * @since 1.0.0
 */
@RestController
@RequestMapping("/api/v1/rooms")
@Tag(name = "Rooms", description = "그룹 채팅방 관리 API")
public class RoomController {

    @Autowired
    private RoomService roomService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoomMemberRepository roomMemberRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private GroupMessageRepository groupMessageRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private AiDigestService aiDigestService;

    @Operation(summary = "채팅방 생성", description = "새로운 그룹 채팅방을 생성합니다")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "채팅방 생성 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청")
    })
    @PostMapping
    public ResponseEntity<?> createRoom(
            @RequestHeader("Authorization") String token,
            @Valid @RequestBody CreateRoomRequest request) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);

        RoomEntity.RoomType roomType = RoomEntity.RoomType.valueOf(request.getRoomType());

        RoomEntity room = roomService.createRoom(
            userId,
            request.getRoomName(),
            request.getDescription(),
            roomType,
            request.getMaxMembers(),
            request.getHandle(),
            request.getDisableForwarding()
        );

        return ResponseEntity.ok(ResponseHelper.builder()
            .message("방이 생성되었습니다")
            .put("roomId", room.getId())
            .put("roomName", room.getRoomName())
            .put("roomType", room.getRoomType().toString())
            .put("handle", room.getHandle())
            .put("disableForwarding", room.getDisableForwarding())
            .build());
    }


    @Operation(summary = "채팅방 정보 수정", description = "채팅방의 이름, 설명, 최대 인원을 수정합니다")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(responseCode = "400", description = "권한 없음 또는 잘못된 요청")
    })
    @PutMapping("/{roomId}")
    public ResponseEntity<?> updateRoom(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Valid @RequestBody UpdateRoomRequest request) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);

        RoomEntity room = roomService.updateRoom(
            roomId,
            userId,
            request.getRoomName(),
            request.getDescription(),
            request.getMaxMembers()
        );

        return ResponseEntity.ok(ResponseHelper.builder()
            .message("Room updated successfully")
            .put("roomId", room.getId())
            .put("roomName", room.getRoomName())
            .build());
    }

    @Operation(summary = "채팅방 삭제", description = "채팅방을 삭제합니다 (방장만 가능)")
    @DeleteMapping("/{roomId}")
    public ResponseEntity<?> deleteRoom(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            roomService.deleteRoom(roomId, userId);
            return ResponseEntity.ok(ResponseHelper.success("Room deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "초대 링크 방 정보 조회 (공개)", description = "초대 링크 또는 핸들을 통해 방 정보를 공개 조회합니다")
    @GetMapping("/invite/{identifier}")
    public ResponseEntity<?> getInviteInfo(
            @Parameter(description = "방 ID 또는 @핸들") @PathVariable String identifier) {
        try {
            Optional<RoomEntity> roomOpt;
            if (identifier.startsWith("@") || (identifier.matches("^[a-zA-Z0-9_]+$") && !identifier.matches("^\\d+$"))) {
                String handle = identifier.startsWith("@") ? identifier : "@" + identifier;
                roomOpt = roomRepository.findByHandleAndIsActiveTrue(handle);
            } else {
                Long roomId = Long.parseLong(identifier);
                roomOpt = roomRepository.findByIdAndIsActiveTrue(roomId);
            }

            if (roomOpt.isEmpty()) {
                return ResponseEntity.status(404).body(Map.of("error", "해당 초대 대화방을 찾을 수 없습니다."));
            }

            RoomEntity room = roomOpt.get();
            Map<String, Object> res = new HashMap<>();
            res.put("id", room.getId());
            res.put("roomName", room.getRoomName());
            res.put("description", room.getDescription());
            res.put("currentMembers", room.getCurrentMembers());
            res.put("maxMembers", room.getMaxMembers());
            res.put("roomImageUrl", room.getRoomImageUrl());
            res.put("handle", room.getHandle());
            res.put("roomType", room.getRoomType().toString());

            return ResponseEntity.ok(res);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "멤버 추가", description = "채팅방에 새로운 멤버를 추가합니다")
    @PostMapping("/{roomId}/members")
    public ResponseEntity<?> addMember(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Valid @RequestBody AddMemberRequest request) {
        Long inviterId = AuthUtil.extractUserId(token, jwtUtil);
        roomService.addMember(roomId, request.getUserId(), inviterId);
        return ResponseEntity.ok(ResponseHelper.success("Member added successfully"));
    }

    @Operation(summary = "멤버 제거", description = "채팅방에서 멤버를 강제 퇴장시킵니다 (관리자/방장만 가능)")
    @DeleteMapping("/{roomId}/members/{userId}")
    public ResponseEntity<?> removeMember(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Parameter(description = "제거할 사용자 ID") @PathVariable Long userId) {
        try {
            Long removerId = AuthUtil.extractUserId(token, jwtUtil);
            roomService.removeMember(roomId, userId, removerId);
            return ResponseEntity.ok(ResponseHelper.success("Member removed successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "채팅방 나가기", description = "채팅방에서 나갑니다")
    @PostMapping("/{roomId}/leave")
    public ResponseEntity<?> leaveRoom(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            roomService.leaveRoom(roomId, userId);
            return ResponseEntity.ok(ResponseHelper.success("Left room successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "메시지 전송", description = "채팅방에 메시지를 전송합니다 (즉시 전송, 무소음, 1회 열람, 예약 발송 지원)")
    @PostMapping("/{roomId}/messages")
    public ResponseEntity<?> sendMessage(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Valid @RequestBody SendMessageRequest request) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);

        GroupMessageEntity.MessageType messageType = GroupMessageEntity.MessageType.valueOf(request.getMessageType());

        LocalDateTime scheduledTime = null;
        if (request.getScheduledAt() != null && !request.getScheduledAt().isBlank()) {
            try {
                if (request.getScheduledAt().endsWith("Z")) {
                    scheduledTime = java.time.Instant.parse(request.getScheduledAt())
                        .atZone(java.time.ZoneOffset.UTC).toLocalDateTime();
                } else {
                    scheduledTime = LocalDateTime.parse(request.getScheduledAt());
                }
            } catch (Exception e1) {
                try {
                    scheduledTime = java.time.Instant.parse(request.getScheduledAt())
                        .atZone(java.time.ZoneOffset.UTC).toLocalDateTime();
                } catch (Exception e2) {
                    // Fallback to null
                }
            }
        }

        GroupMessageEntity message = roomService.sendMessage(roomId, userId, request.getContent(), messageType,
                request.getIsViewOnce(), request.getIsSilent(), scheduledTime);

        boolean isPending = (message.getIsDelivered() != null && !message.getIsDelivered());

        return ResponseEntity.ok(ResponseHelper.builder()
            .put("messageId", message.getId())
            .put("content", message.getContent())
            .put("timestamp", message.getTimestamp().toString())
            .put("isViewOnce", message.getIsViewOnce())
            .put("isSilent", message.getIsSilent())
            .put("scheduledAt", message.getScheduledAt() != null ? message.getScheduledAt().toString() : null)
            .put("isDelivered", message.getIsDelivered())
            .put("status", isPending ? "SCHEDULED" : "SENT")
            .build());
    }

    @Operation(summary = "예약 메시지 목록 조회", description = "내가 해당 방에 예약해둔 미발송 메시지 목록을 조회합니다")
    @GetMapping("/{roomId}/scheduled-messages")
    public ResponseEntity<?> getScheduledMessages(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            List<GroupMessageEntity> list = groupMessageRepository
                .findPendingScheduledMessagesByRoomAndSender(roomId, userId);

            List<Map<String, Object>> result = list.stream().map(m -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", m.getId());
                map.put("content", m.getContent());
                map.put("messageType", m.getMessageType().name());
                map.put("scheduledAt", m.getScheduledAt() != null ? m.getScheduledAt().toString() : null);
                map.put("isSilent", m.getIsSilent());
                map.put("isDelivered", m.getIsDelivered());
                return map;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "예약 메시지 취소/삭제", description = "발송 전 예약된 메시지를 취소합니다")
    @DeleteMapping("/{roomId}/scheduled-messages/{messageId}")
    public ResponseEntity<?> cancelScheduledMessage(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Parameter(description = "메시지 ID") @PathVariable Long messageId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            Optional<GroupMessageEntity> opt = groupMessageRepository.findById(messageId);
            if (opt.isPresent()) {
                GroupMessageEntity m = opt.get();
                if (m.getRoomId().equals(roomId) && m.getSenderId().equals(userId) && Boolean.FALSE.equals(m.getIsDelivered())) {
                    m.setIsDeleted(true);
                    groupMessageRepository.save(m);
                    return ResponseEntity.ok(Map.of("success", true, "messageId", messageId, "status", "CANCELLED"));
                }
            }
            return ResponseEntity.badRequest().body(Map.of("error", "예약 메시지를 찾을 수 없거나 이미 발송되었습니다"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "메시지 조회", description = "채팅방의 최근 메시지 100개를 조회합니다")
    @GetMapping("/{roomId}/messages")
    public ResponseEntity<?> getRoomMessages(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);

            List<GroupMessageEntity> messages = roomService.getRoomMessages(roomId, userId);

            List<Map<String, Object>> result = messages.stream().map(msg -> {
                Optional<UserEntity> senderOpt = userRepository.findById(msg.getSenderId());

                Map<String, Object> msgMap = new HashMap<>();
                msgMap.put("id", msg.getId());
                msgMap.put("senderId", msg.getSenderId());
                msgMap.put("senderName", (msg.getSenderName() != null && !msg.getSenderName().isBlank())
                        ? msg.getSenderName()
                        : senderOpt.map(UserEntity::getDisplayName).orElse("Unknown"));
                msgMap.put("content", msg.getContent());
                msgMap.put("messageType", msg.getMessageType().toString());
                msgMap.put("timestamp", msg.getTimestamp().toString());
                msgMap.put("editedAt", msg.getEditedAt() != null ? msg.getEditedAt().toString() : null);
                msgMap.put("securityType", msg.getSecurityType() != null ? msg.getSecurityType().toString() : "NORMAL");
                msgMap.put("readCount", msg.getReadCount());
                msgMap.put("isMine", msg.getSenderId().equals(userId));
                msgMap.put("isSilent", msg.getIsSilent() != null ? msg.getIsSilent() : false);
                msgMap.put("isViewOnce", msg.getIsViewOnce());
                msgMap.put("isDeleted", msg.getIsDeleted() != null ? msg.getIsDeleted() : false);

                return msgMap;
            }).collect(Collectors.toList());

            Collections.reverse(result);

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "1회 열람 메시지 즉시 파기", description = "1회 열람 메시지를 확인 후 5초 뒤 서버에서 영구 삭제 처리합니다")
    @PostMapping("/{roomId}/messages/{messageId}/burn")
    public ResponseEntity<?> burnMessage(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Parameter(description = "메시지 ID") @PathVariable Long messageId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            Optional<GroupMessageEntity> msgOpt = groupMessageRepository.findById(messageId);
            if (msgOpt.isPresent()) {
                GroupMessageEntity msg = msgOpt.get();
                if (msg.getRoomId().equals(roomId)) {
                    msg.setIsDeleted(true);
                    msg.setDeletedAt(LocalDateTime.now());
                    msg.setContent("🔥 열람 후 자동 파기된 메시지입니다");
                    groupMessageRepository.save(msg);
                }
            }
            return ResponseEntity.ok(Map.of("success", true, "messageId", messageId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "대화방 AI 3줄 요약 및 스마트 할일/일정 추출", description = "최근 대화 내역을 분석하여 핵심 3줄 요약과 약속/할일/정산 액션 아이템을 도출합니다")
    @GetMapping("/{roomId}/ai-digest")
    public ResponseEntity<?> getRoomAiDigest(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            // Verify membership
            roomMemberRepository.findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
                    .orElseThrow(() -> new IllegalArgumentException("방 참여자만 AI 요약을 조회할 수 있습니다"));

            Map<String, Object> digest = aiDigestService.generateDigest(roomId);
            return ResponseEntity.ok(digest);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "메시지 수정", description = "전송한 메시지를 실시간으로 수정합니다 (발신자 본인만 가능)")
    @PutMapping("/{roomId}/messages/{messageId}")
    public ResponseEntity<?> editMessage(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Parameter(description = "메시지 ID") @PathVariable Long messageId,
            @RequestBody Map<String, String> request) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            String newContent = request.get("content");
            GroupMessageEntity updated = roomService.editMessage(roomId, messageId, userId, newContent);

            return ResponseEntity.ok(ResponseHelper.builder()
                .message("메시지가 수정되었습니다")
                .put("messageId", updated.getId())
                .put("content", newContent)
                .put("editedAt", updated.getEditedAt().toString())
                .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "메시지 양방향 완전 삭제 (Unsend)", description = "모든 참여자의 대화방에서 메시지를 즉시 삭제합니다 (발신자 또는 방 관리자)")
    @DeleteMapping("/{roomId}/messages/{messageId}")
    public ResponseEntity<?> deleteMessageForEveryone(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId,
            @Parameter(description = "메시지 ID") @PathVariable Long messageId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            roomService.deleteMessageForEveryone(roomId, messageId, userId);
            return ResponseEntity.ok(ResponseHelper.success("메시지가 모든 사용자에게서 삭제되었습니다"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "공개 그룹/채널 구독(참여)", description = "공개 채팅방(PUBLIC) 또는 방송 채널(CHANNEL)에 즉시 참여합니다")
    @PostMapping("/{roomId}/join")
    public ResponseEntity<?> joinPublicRoom(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            RoomEntity room = roomService.joinPublicRoom(roomId, userId);
            return ResponseEntity.ok(ResponseHelper.builder()
                .message("참여 완료")
                .put("roomId", room.getId())
                .put("roomName", room.getRoomName())
                .put("roomType", room.getRoomType().toString())
                .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "저장된 메시지 (Saved Messages) 조회", description = "개인 클라우드 보관함(Saved Messages) 방을 조회하거나 자동 생성합니다")
    @GetMapping("/saved-messages")
    public ResponseEntity<?> getSavedMessagesRoom(@RequestHeader("Authorization") String token) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            RoomEntity room = roomService.getOrCreateSavedMessagesRoom(userId);
            return ResponseEntity.ok(ResponseHelper.builder()
                .put("roomId", room.getId())
                .put("roomName", room.getRoomName())
                .put("description", room.getDescription())
                .put("roomType", room.getRoomType().toString())
                .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "메시지 읽음 처리", description = "채팅방의 메시지를 읽음으로 표시합니다")
    @PostMapping("/{roomId}/read")
    public ResponseEntity<?> markAsRead(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            roomService.markAsRead(roomId, userId);
            return ResponseEntity.ok(ResponseHelper.success("Messages marked as read"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "내 채팅방 목록", description = "내가 참여 중인 모든 채팅방을 조회합니다")
    @GetMapping("/my-rooms")
    public ResponseEntity<?> getMyRooms(@RequestHeader("Authorization") String token) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);

            List<RoomEntity> rooms = roomService.getUserRooms(userId);

            List<Map<String, Object>> result = rooms.stream().map(room -> {
                Optional<RoomMemberEntity> membershipOpt = roomMemberRepository
                    .findByRoomIdAndUserIdAndIsActiveTrue(room.getId(), userId);

                Map<String, Object> roomMap = new HashMap<>();
                roomMap.put("roomId", room.getId());
                roomMap.put("roomName", room.getRoomName());
                roomMap.put("description", room.getDescription());
                roomMap.put("roomType", room.getRoomType().toString());
                roomMap.put("handle", room.getHandle());
                roomMap.put("disableForwarding", room.getDisableForwarding());
                roomMap.put("currentMembers", room.getCurrentMembers());
                roomMap.put("maxMembers", room.getMaxMembers());
                roomMap.put("lastMessage", room.getLastMessage());
                roomMap.put("lastMessageTime", room.getLastMessageTime() != null
                    ? room.getLastMessageTime().toString() : null);
                roomMap.put("unreadCount", membershipOpt.map(RoomMemberEntity::getUnreadCount).orElse(0));
                roomMap.put("myRole", membershipOpt.map(m -> m.getRole().toString()).orElse("MEMBER"));

                return roomMap;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "채팅방 멤버 조회", description = "채팅방의 모든 멤버를 조회합니다")
    @GetMapping("/{roomId}/members")
    public ResponseEntity<?> getRoomMembers(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "채팅방 ID") @PathVariable Long roomId) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);

            List<RoomMemberEntity> members = roomService.getRoomMembers(roomId, userId);

            List<Map<String, Object>> result = members.stream().map(member -> {
                Optional<UserEntity> userOpt = userRepository.findById(member.getUserId());

                Map<String, Object> memberMap = new HashMap<>();
                memberMap.put("userId", member.getUserId());
                memberMap.put("username", userOpt.map(UserEntity::getUsername).orElse("Unknown"));
                memberMap.put("displayName", userOpt.map(UserEntity::getDisplayName).orElse("Unknown"));
                memberMap.put("role", member.getRole().toString());
                memberMap.put("isOnline", userOpt.map(UserEntity::getIsOnline).orElse(false));
                memberMap.put("joinedAt", member.getJoinedAt().toString());

                return memberMap;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "채팅방 검색", description = "키워드 또는 @핸들로 채팅방/채널을 검색합니다")
    @GetMapping("/search")
    public ResponseEntity<?> searchRooms(
            @RequestHeader("Authorization") String token,
            @Parameter(description = "검색 키워드") @RequestParam String keyword) {
        try {
            List<RoomEntity> rooms = roomService.searchRooms(keyword);

            List<Map<String, Object>> result = rooms.stream().map(room -> {
                Map<String, Object> roomMap = new HashMap<>();
                roomMap.put("roomId", room.getId());
                roomMap.put("roomName", room.getRoomName());
                roomMap.put("description", room.getDescription());
                roomMap.put("roomType", room.getRoomType().toString());
                roomMap.put("handle", room.getHandle());
                roomMap.put("disableForwarding", room.getDisableForwarding());
                roomMap.put("currentMembers", room.getCurrentMembers());
                roomMap.put("maxMembers", room.getMaxMembers());

                return roomMap;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }
}
