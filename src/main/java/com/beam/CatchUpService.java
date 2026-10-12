package com.beam;

import com.beam.dto.CatchUpResponse;
import com.beam.exception.RoomException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * CatchUpService
 * 단체 채팅방의 밀린 대화 내용을 분석하여 3초 만에 파악할 수 있는 요약,
 * 필수 할 일(Action Items), 주요 합의/결정사항을 제공합니다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CatchUpService {

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final GroupMessageRepository groupMessageRepository;
    private final UserRepository userRepository;
    private final MessageEncryptionService encryptionService;

    // 할 일 / 요청 패턴
    private static final Pattern ACTION_PATTERN = Pattern.compile(
        ".*(부탁|해줘|해주세요|확인|제출|투표|참석|준비|공유|보내|정리|연락|알려|기한|까지).*");

    // 결정 / 합의 패턴
    private static final Pattern DECISION_PATTERN = Pattern.compile(
        ".*(확정|결정|하기로|만나요|모입시다|약속|장소는|시간은|원|오후|오전|내일|오늘|금요일|월요일|화요일|수요일|목요일|토요일|일요일).*");

    @Transactional(readOnly = true)
    public CatchUpResponse generateCatchUp(Long roomId, Long userId) {
        // 1. 방 및 멤버 권한 확인
        roomRepository.findByIdAndIsActiveTrue(roomId)
            .orElseThrow(() -> RoomException.notFound(roomId));

        roomMemberRepository.findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
            .orElseThrow(() -> RoomException.notMember(roomId, userId));

        // 2. 최근 메시지 조회 (최신순 50개 조회 후 시간순 정렬)
        List<GroupMessageEntity> rawMessages = groupMessageRepository
            .findTop100ByRoomIdAndIsDeletedFalseOrderByTimestampDesc(roomId);

        if (rawMessages.isEmpty()) {
            return CatchUpResponse.builder()
                .roomId(roomId)
                .analyzedMessageCount(0)
                .summaries(List.of("최근 대화 내용이 없습니다."))
                .actionItems(Collections.emptyList())
                .keyDecisions(Collections.emptyList())
                .keyParticipants(Collections.emptyList())
                .generatedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")))
                .build();
        }

        // 최신 50개 제한 & 시간 오름차순 정렬
        List<GroupMessageEntity> messages = rawMessages.stream()
            .limit(50)
            .sorted(Comparator.comparing(GroupMessageEntity::getTimestamp))
            .collect(Collectors.toList());

        // 발신자 이름 캐시
        Set<Long> senderIds = messages.stream().map(GroupMessageEntity::getSenderId).collect(Collectors.toSet());
        Map<Long, String> userNames = userRepository.findAllById(senderIds).stream()
            .collect(Collectors.toMap(UserEntity::getId, UserEntity::getUsername));

        // 메시지 복호화 및 화자 매핑
        List<String> decryptedContents = new ArrayList<>();
        Map<String, Integer> speakerCounts = new HashMap<>();
        List<String> candidateActionItems = new ArrayList<>();
        List<String> candidateDecisions = new ArrayList<>();

        for (GroupMessageEntity msg : messages) {
            String senderName = userNames.getOrDefault(msg.getSenderId(), "멤버");
            speakerCounts.put(senderName, speakerCounts.getOrDefault(senderName, 0) + 1);

            String content = msg.getContent();
            if (Boolean.TRUE.equals(msg.getIsEncrypted()) && encryptionService != null) {
                try {
                    content = encryptionService.decryptRoomMessage(content, String.valueOf(roomId), true);
                } catch (Exception e) {
                    log.warn("Failed to decrypt message {}: {}", msg.getId(), e.getMessage());
                }
            }

            if (content != null && !content.trim().isEmpty()) {
                String cleanContent = content.trim();
                decryptedContents.add(senderName + ": " + cleanContent);

                // 할 일 / 액션 아이템 감지
                if (ACTION_PATTERN.matcher(cleanContent).matches()) {
                    candidateActionItems.add("[" + senderName + "] " + cleanContent);
                }

                // 결정 사항 감지
                if (DECISION_PATTERN.matcher(cleanContent).matches()) {
                    candidateDecisions.add("[" + senderName + "] " + cleanContent);
                }
            }
        }

        // 주요 참여자 (발언 횟수 상위 3명)
        List<String> keyParticipants = speakerCounts.entrySet().stream()
            .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
            .limit(3)
            .map(Map.Entry::getKey)
            .collect(Collectors.toList());

        // 3줄 핵심 요약 생성
        List<String> summaries = new ArrayList<>();
        int msgCount = decryptedContents.size();
        String participantsStr = String.join(", ", keyParticipants);

        summaries.add(String.format("총 %d개의 최근 대화가 오갔으며, %s 님이 활발히 참여했습니다.", msgCount, participantsStr));

        if (!candidateDecisions.isEmpty()) {
            summaries.add("주요 협의 사항: " + candidateDecisions.get(candidateDecisions.size() - 1));
        } else if (msgCount >= 2) {
            summaries.add("최근 대화 진행: " + decryptedContents.get(msgCount / 2));
        } else {
            summaries.add("주요 안건에 대한 활발한 의견 교환이 진행 중입니다.");
        }

        if (!candidateActionItems.isEmpty()) {
            summaries.add("확인 필요 액션: " + candidateActionItems.get(candidateActionItems.size() - 1));
        } else {
            summaries.add("최신 상태: " + decryptedContents.get(msgCount - 1));
        }

        // Action Items 최대 5개 정제
        List<String> actionItems = candidateActionItems.stream()
            .distinct()
            .limit(5)
            .collect(Collectors.toList());

        // Decisions 최대 5개 정제
        List<String> keyDecisions = candidateDecisions.stream()
            .distinct()
            .limit(5)
            .collect(Collectors.toList());

        return CatchUpResponse.builder()
            .roomId(roomId)
            .analyzedMessageCount(msgCount)
            .summaries(summaries)
            .actionItems(actionItems)
            .keyDecisions(keyDecisions)
            .keyParticipants(keyParticipants)
            .generatedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")))
            .build();
    }
}
