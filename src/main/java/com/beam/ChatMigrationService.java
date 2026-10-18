package com.beam;

import com.beam.dto.ChatMigrationPreviewResponse;
import com.beam.dto.ChatMigrationPreviewResponse.ParsedMessageItem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ChatMigrationService {

    private static final Logger log = LoggerFactory.getLogger(ChatMigrationService.class);

    @Autowired
    private GroupMessageRepository groupMessageRepository;

    @Autowired
    private RoomRepository roomRepository;

    // Pattern 1: iOS KakaoTalk style: [홍길동] [오후 2:30] 안녕하세요
    private static final Pattern PATTERN_IOS = Pattern.compile("^\\[([^\\]]+)\\]\\s*\\[(오전|오후|AM|PM)?\\s*(\\d{1,2}):(\\d{2})\\]\\s*(.*)$");

    // Pattern 2: Android/PC KakaoTalk style 1: 2024. 5. 12. 14:30, 홍길동 : 안녕하세요
    // Or: 2024년 5월 12일 오후 2:30, 홍길동 : 안녕하세요
    private static final Pattern PATTERN_ANDROID_1 = Pattern.compile("^(\\d{4})[.\\-년]\\s*(\\d{1,2})[.\\-월]\\s*(\\d{1,2})일?\\.?\\s*(오전|오후|AM|PM)?\\s*(\\d{1,2}):(\\d{2})[\\s,]+([^:]+):\\s*(.*)$");

    // Pattern 3: Date header line: --------------- 2024년 5월 12일 일요일 ---------------
    private static final Pattern PATTERN_DATE_HEADER = Pattern.compile("^-*\\s*(\\d{4})[.\\-년/]\\s*(\\d{1,2})[.\\-월/]\\s*(\\d{1,2})일?\\.?\\s*([월화수목금토일]요일|[A-Za-z]+)?\\s*-*$");

    // Pattern 4: Telegram export txt: [12.05.2024 14:30:15] 홍길동: 안녕하세요
    private static final Pattern PATTERN_TELEGRAM = Pattern.compile("^\\[(\\d{2})\\.(\\d{2})\\.(\\d{4})\\s+(\\d{2}):(\\d{2}):?(\\d{2})?\\]\\s*([^:]+):\\s*(.*)$");

    public static class RawParsedMessage {
        public String senderName;
        public String content;
        public LocalDateTime timestamp;

        public RawParsedMessage(String senderName, String content, LocalDateTime timestamp) {
            this.senderName = senderName;
            this.content = content;
            this.timestamp = timestamp;
        }
    }

    public List<RawParsedMessage> parseText(String text) {
        List<RawParsedMessage> results = new ArrayList<>();
        if (text == null || text.isBlank()) {
            return results;
        }

        String[] lines = text.split("\\r?\\n");
        LocalDate currentDate = LocalDate.now();
        RawParsedMessage lastMessage = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                continue;
            }

            // 1. Check Date header (only when no colon)
            if (!line.contains(":") && !line.startsWith("[")) {
                Matcher dateMatcher = PATTERN_DATE_HEADER.matcher(line);
                if (dateMatcher.matches()) {
                    try {
                        int y = Integer.parseInt(dateMatcher.group(1));
                        int m = Integer.parseInt(dateMatcher.group(2));
                        int d = Integer.parseInt(dateMatcher.group(3));
                        currentDate = LocalDate.of(y, m, d);
                        continue;
                    } catch (Exception ignored) {}
                }
            }

            // 2. Check Android Kakao style (has full date in line)
            Matcher aMatcher = PATTERN_ANDROID_1.matcher(line);
            if (aMatcher.matches()) {
                try {
                    int y = Integer.parseInt(aMatcher.group(1));
                    int m = Integer.parseInt(aMatcher.group(2));
                    int d = Integer.parseInt(aMatcher.group(3));
                    String ampm = aMatcher.group(4);
                    int hour = Integer.parseInt(aMatcher.group(5));
                    int min = Integer.parseInt(aMatcher.group(6));
                    String sender = aMatcher.group(7).trim();
                    String content = aMatcher.group(8).trim();

                    hour = normalizeHour(hour, ampm);
                    LocalDateTime ldt = LocalDateTime.of(y, m, d, hour, min, 0);

                    lastMessage = new RawParsedMessage(sender, content, ldt);
                    results.add(lastMessage);
                    currentDate = LocalDate.of(y, m, d);
                    continue;
                } catch (Exception ignored) {}
            }

            // 3. Check iOS Kakao style: [홍길동] [오후 2:30] 내용
            Matcher iosMatcher = PATTERN_IOS.matcher(line);
            if (iosMatcher.matches()) {
                try {
                    String sender = iosMatcher.group(1).trim();
                    String ampm = iosMatcher.group(2);
                    int hour = Integer.parseInt(iosMatcher.group(3));
                    int min = Integer.parseInt(iosMatcher.group(4));
                    String content = iosMatcher.group(5).trim();

                    hour = normalizeHour(hour, ampm);
                    LocalDateTime ldt = LocalDateTime.of(currentDate, LocalTime.of(hour, min, 0));

                    lastMessage = new RawParsedMessage(sender, content, ldt);
                    results.add(lastMessage);
                    continue;
                } catch (Exception ignored) {}
            }

            // 4. Check Telegram style: [12.05.2024 14:30:15] 홍길동: 내용
            Matcher tgMatcher = PATTERN_TELEGRAM.matcher(line);
            if (tgMatcher.matches()) {
                try {
                    int d = Integer.parseInt(tgMatcher.group(1));
                    int m = Integer.parseInt(tgMatcher.group(2));
                    int y = Integer.parseInt(tgMatcher.group(3));
                    int hour = Integer.parseInt(tgMatcher.group(4));
                    int min = Integer.parseInt(tgMatcher.group(5));
                    int sec = tgMatcher.group(6) != null ? Integer.parseInt(tgMatcher.group(6)) : 0;
                    String sender = tgMatcher.group(7).trim();
                    String content = tgMatcher.group(8).trim();

                    LocalDateTime ldt = LocalDateTime.of(y, m, d, hour, min, sec);
                    lastMessage = new RawParsedMessage(sender, content, ldt);
                    results.add(lastMessage);
                    currentDate = LocalDate.of(y, m, d);
                    continue;
                } catch (Exception ignored) {}
            }

            // 5. Continuation of previous message (multiline)
            if (lastMessage != null) {
                lastMessage.content = lastMessage.content + "\n" + rawLine;
            }
        }

        return results;
    }

    private int normalizeHour(int hour, String ampm) {
        if (ampm != null) {
            if ("오후".equals(ampm) || "PM".equalsIgnoreCase(ampm)) {
                if (hour < 12) hour += 12;
            } else if ("오전".equals(ampm) || "AM".equalsIgnoreCase(ampm)) {
                if (hour == 12) hour = 0;
            }
        }
        return Math.min(23, Math.max(0, hour));
    }

    public ChatMigrationPreviewResponse preview(String text) {
        List<RawParsedMessage> messages = parseText(text);

        Map<String, Integer> participants = new LinkedHashMap<>();
        for (RawParsedMessage msg : messages) {
            participants.put(msg.senderName, participants.getOrDefault(msg.senderName, 0) + 1);
        }

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
        String startDate = messages.isEmpty() ? null : messages.get(0).timestamp.format(dtf);
        String endDate = messages.isEmpty() ? null : messages.get(messages.size() - 1).timestamp.format(dtf);

        List<ParsedMessageItem> samples = new ArrayList<>();
        int limit = Math.min(5, messages.size());
        for (int i = 0; i < limit; i++) {
            RawParsedMessage m = messages.get(i);
            samples.add(new ParsedMessageItem(m.senderName, m.content, m.timestamp.format(dtf)));
        }

        String detectedFormat = "UNKNOWN";
        if (!messages.isEmpty()) {
            if (text.contains("---------------")) detectedFormat = "KAKAO_IOS";
            else if (text.contains(". ") && text.contains(":")) detectedFormat = "KAKAO_ANDROID_PC";
            else if (text.startsWith("[")) detectedFormat = "TELEGRAM_OR_IOS";
        }

        return new ChatMigrationPreviewResponse(
                messages.size(),
                participants,
                startDate,
                endDate,
                detectedFormat,
                samples
        );
    }

    @Transactional
    public Map<String, Object> executeMigration(Long roomId, Long currentUserId, String text) {
        RoomEntity room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found: " + roomId));

        List<RawParsedMessage> messages = parseText(text);
        if (messages.isEmpty()) {
            throw new IllegalArgumentException("파싱 가능한 대화 내역이 없습니다. 카카오톡 내보내기 텍스트 형식인지 확인해주세요.");
        }

        List<GroupMessageEntity> entitiesToSave = new ArrayList<>();
        for (RawParsedMessage raw : messages) {
            GroupMessageEntity entity = GroupMessageEntity.builder()
                    .roomId(roomId)
                    .senderId(currentUserId) // Recorded under current executor user
                    .senderName(raw.senderName) // Preserves original KakaoTalk nickname!
                    .content(raw.content)
                    .messageType(GroupMessageEntity.MessageType.TEXT)
                    .timestamp(raw.timestamp)
                    .readCount(1)
                    .isDeleted(false)
                    .build();
            entitiesToSave.add(entity);
        }

        // Batch save
        groupMessageRepository.saveAll(entitiesToSave);

        // System notification message
        GroupMessageEntity sysNotice = GroupMessageEntity.builder()
                .roomId(roomId)
                .senderId(currentUserId)
                .senderName("BEAM 시스템")
                .content(String.format("📥 카카오톡 대화 내역 총 %,d건이 성공적으로 복원되었습니다. (기간: %s ~ %s)",
                        messages.size(),
                        messages.get(0).timestamp.toLocalDate(),
                        messages.get(messages.size() - 1).timestamp.toLocalDate()))
                .messageType(GroupMessageEntity.MessageType.SYSTEM)
                .timestamp(LocalDateTime.now())
                .readCount(1)
                .isDeleted(false)
                .build();
        groupMessageRepository.save(sysNotice);

        // Update room's last message
        RawParsedMessage latest = messages.get(messages.size() - 1);
        room.setLastMessage(latest.content);
        room.setLastMessageTime(latest.timestamp.isAfter(LocalDateTime.now()) ? LocalDateTime.now() : latest.timestamp);
        roomRepository.save(room);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("importedCount", messages.size());
        response.put("participantCount", messages.stream().map(m -> m.senderName).distinct().count());
        response.put("firstDate", messages.get(0).timestamp.toString());
        response.put("lastDate", latest.timestamp.toString());

        log.info("Successfully migrated {} messages into room {}", messages.size(), roomId);
        return response;
    }
}
