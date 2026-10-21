package com.beam;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
public class AiDigestService {

    @Autowired
    private GroupMessageRepository groupMessageRepository;

    @Autowired
    private UserRepository userRepository;

    // Regex patterns for smart extraction
    private static final Pattern TIME_PATTERN = Pattern.compile(
        "(\\d{1,2}월\\s*\\d{1,2}일|내일|모레|오늘|월요일|화요일|수요일|목요일|금요일|토요일|일요일|오전\\s*\\d{1,2}시(?:\\s*\\d{1,2}분)?|오후\\s*\\d{1,2}시(?:\\s*\\d{1,2}분)?|\\d{1,2}:\\d{2})"
    );
    private static final Pattern MONEY_PATTERN = Pattern.compile(
        "(\\d{1,3}(?:,\\d{3})+|\\d+)(?:원|만원|천원|달러)"
    );
    private static final Pattern URL_PATTERN = Pattern.compile(
        "https?://[\\w\\-\\.]+(?::\\d+)?(?:/[^\\s]*)?"
    );
    private static final Pattern ACTION_PATTERN = Pattern.compile(
        "(?:확인\\s*부탁|부탁드립니다|해주세요|하기로\\s*함|준비|공유|전달|검토|진행|제출|정산|예약)"
    );

    public Map<String, Object> generateDigest(Long roomId) {
        List<GroupMessageEntity> messages = groupMessageRepository.findByRoomIdAndIsDeletedFalseOrderByTimestampAsc(roomId);
        if (messages.isEmpty()) {
            Map<String, Object> empty = new HashMap<>();
            empty.put("summary", List.of("대화 내역이 아직 없습니다."));
            empty.put("actionItems", Collections.emptyList());
            empty.put("topics", Collections.emptyList());
            empty.put("sentiment", "대기 중");
            empty.put("analyzedMessageCount", 0);
            empty.put("generatedAt", LocalDateTime.now().toString());
            return empty;
        }

        // Limit to recent 50 messages
        int startIdx = Math.max(0, messages.size() - 50);
        List<GroupMessageEntity> recentMessages = messages.subList(startIdx, messages.size());

        // Cache user names
        Set<Long> userIds = recentMessages.stream().map(GroupMessageEntity::getSenderId).collect(Collectors.toSet());
        Map<Long, String> userNames = new HashMap<>();
        userRepository.findAllById(userIds).forEach(u -> userNames.put(u.getId(), u.getDisplayName() != null ? u.getDisplayName() : u.getUsername()));

        List<Map<String, Object>> actionItems = new ArrayList<>();
        List<String> rawTexts = new ArrayList<>();
        Set<String> topics = new LinkedHashSet<>();

        for (GroupMessageEntity msg : recentMessages) {
            String text = msg.getContent();
            if (text == null || text.isBlank()) continue;
            String sender = userNames.getOrDefault(msg.getSenderId(), "참여자 " + msg.getSenderId());

            // Check if POLL or BILL
            if (msg.getMessageType() == GroupMessageEntity.MessageType.POLL) {
                topics.add("#투표진행");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "POLL");
                item.put("content", "실시간 참여 투표 진행 중");
                item.put("sender", sender);
                actionItems.add(item);
                continue;
            }
            if (msg.getMessageType() == GroupMessageEntity.MessageType.BILL) {
                topics.add("#정산/N빵");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "PAYMENT");
                item.put("content", "정산 및 송금 요청 등록됨");
                item.put("sender", sender);
                actionItems.add(item);
                continue;
            }
            if (msg.getMessageType() == GroupMessageEntity.MessageType.P2P_FILE) {
                topics.add("#대용량파일전송");
                continue;
            }

            rawTexts.add(sender + ": " + text);

            // Extract schedules / times
            Matcher timeMatcher = TIME_PATTERN.matcher(text);
            if (timeMatcher.find()) {
                topics.add("#약속/일정");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "SCHEDULE");
                item.put("time", timeMatcher.group());
                item.put("content", text);
                item.put("sender", sender);
                actionItems.add(item);
            }

            // Extract Action items / requests
            Matcher actionMatcher = ACTION_PATTERN.matcher(text);
            if (actionMatcher.find()) {
                topics.add("#할일/요청");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "TODO");
                item.put("keyword", actionMatcher.group());
                item.put("content", text);
                item.put("sender", sender);
                actionItems.add(item);
            }

            // Extract Money / Split items
            Matcher moneyMatcher = MONEY_PATTERN.matcher(text);
            if (moneyMatcher.find() && (text.contains("원") || text.contains("정산") || text.contains("계좌"))) {
                topics.add("#정산");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "PAYMENT");
                item.put("amount", moneyMatcher.group());
                item.put("content", text);
                item.put("sender", sender);
                actionItems.add(item);
            }

            // Extract Links
            Matcher urlMatcher = URL_PATTERN.matcher(text);
            if (urlMatcher.find()) {
                topics.add("#공유링크");
                Map<String, Object> item = new HashMap<>();
                item.put("type", "LINK");
                item.put("url", urlMatcher.group());
                item.put("content", text);
                item.put("sender", sender);
                actionItems.add(item);
            }
        }

        // Generate 3 structured summary bullet points
        List<String> summary = new ArrayList<>();
        int msgCount = recentMessages.size();
        int participantCount = userNames.size();

        summary.add(String.format("최근 %d개의 대화에서 %d명의 참여자가 주요 안건을 활발히 논의했습니다.", msgCount, participantCount));

        if (!topics.isEmpty()) {
            summary.add("주요 논의 주제: " + String.join(" ", topics.stream().limit(4).toList()));
        } else {
            summary.add("일상적인 소통과 메시지 교환이 주를 이루었습니다.");
        }

        if (!actionItems.isEmpty()) {
            summary.add(String.format("확인 및 실행이 필요한 액션 아이템 %d건이 감지되었습니다 (약속, 일정, 할 일 포함).", actionItems.size()));
        } else {
            summary.add("현재 대화방에서 긴급하게 후속 조치가 필요한 할 일은 발견되지 않았습니다.");
        }

        // Limit action items to top 10 unique
        List<Map<String, Object>> dedupedActions = actionItems.stream()
            .collect(Collectors.toMap(
                m -> String.valueOf(m.get("content")),
                m -> m,
                (existing, replacing) -> existing
            ))
            .values().stream().limit(10).toList();

        Map<String, Object> response = new HashMap<>();
        response.put("summary", summary);
        response.put("actionItems", dedupedActions);
        response.put("topics", topics.stream().limit(6).toList());
        response.put("sentiment", actionItems.size() > 2 ? "🎯 업무 및 계획 집중 모드" : "💬 활발한 일상 소통 모드");
        response.put("analyzedMessageCount", msgCount);
        response.put("generatedAt", LocalDateTime.now().toString());

        return response;
    }
}
