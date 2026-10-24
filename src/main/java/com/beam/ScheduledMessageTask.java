package com.beam;

import com.beam.websocket.WebSocketMessageSender;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
public class ScheduledMessageTask {

    @Autowired
    private GroupMessageRepository groupMessageRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private WebSocketMessageSender messageSender;

    @Autowired
    private UserRepository userRepository;

    @Scheduled(fixedRate = 2000)
    @Transactional
    public void processPendingScheduledMessages() {
        LocalDateTime now = LocalDateTime.now();
        List<GroupMessageEntity> pendingMessages = groupMessageRepository.findPendingScheduledMessages(now);

        if (pendingMessages.isEmpty()) {
            return;
        }

        log.info("발송 대기 예약 메시지 {}건 발견 - 자동 발송 시작", pendingMessages.size());

        for (GroupMessageEntity msg : pendingMessages) {
            try {
                msg.setIsDelivered(true);
                groupMessageRepository.save(msg);

                // Update room lastMessage
                roomRepository.findById(msg.getRoomId()).ifPresent(room -> {
                    String preview = msg.getContent() != null && msg.getContent().length() > 50
                            ? msg.getContent().substring(0, 50) + "..."
                            : msg.getContent();
                    room.setLastMessage(preview);
                    room.setLastMessageTime(now);
                    room.setLastMessageSenderId(msg.getSenderId());
                    roomRepository.save(room);
                });

                // Get sender name
                String senderName = msg.getSenderName();
                if (senderName == null || senderName.isBlank()) {
                    senderName = userRepository.findById(msg.getSenderId())
                            .map(UserEntity::getDisplayName)
                            .orElse("User " + msg.getSenderId());
                }

                // Broadcast via WebSocket
                ChatMessage chatMessage = new ChatMessage();
                chatMessage.setType("message");
                chatMessage.setId(msg.getId());
                chatMessage.setRoomId(msg.getRoomId().toString());
                chatMessage.setUserId(msg.getSenderId());
                chatMessage.setSender(senderName);
                chatMessage.setContent(msg.getContent());
                chatMessage.setTimestamp(now.toString());
                chatMessage.setIsSilent(Boolean.TRUE.equals(msg.getIsSilent()));
                chatMessage.setIsViewOnce(Boolean.TRUE.equals(msg.getIsViewOnce()));

                messageSender.broadcastToRoom(msg.getRoomId().toString(), chatMessage);
                log.info("예약 메시지 ID {} 발송 완료 -> 방 {}", msg.getId(), msg.getRoomId());

            } catch (Exception e) {
                log.error("예약 메시지 ID {} 발송 중 오류: {}", msg.getId(), e.getMessage(), e);
            }
        }
    }
}
