package com.beam;

import com.beam.dto.ChatMigrationPreviewResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class ChatMigrationServiceTest {

    private final ChatMigrationService migrationService = new ChatMigrationService();

    @Test
    @DisplayName("iOS 카카오톡 텍스트 형식 파싱 검증")
    void testParseIosKakaoTalk() {
        String sample = "--------------- 2024년 5월 12일 일요일 ---------------\n" +
                "[홍길동] [오후 2:30] 안녕하세요 오랜만이에요!\n" +
                "[이영희] [오후 2:31] 어 반가워 잘 지냈어?\n" +
                "[홍길동] [오후 2:32] 응 이번에 BEAM 메신저로\n" +
                "다들 넘어오고 있어!\n";

        List<ChatMigrationService.RawParsedMessage> messages = migrationService.parseText(sample);

        assertEquals(3, messages.size());
        assertEquals("홍길동", messages.get(0).senderName);
        assertEquals("안녕하세요 오랜만이에요!", messages.get(0).content);
        assertEquals(14, messages.get(0).timestamp.getHour());
        assertEquals(30, messages.get(0).timestamp.getMinute());

        assertEquals("이영희", messages.get(1).senderName);
        assertEquals("어 반가워 잘 지냈어?", messages.get(1).content);

        // Multiline check
        assertEquals("홍길동", messages.get(2).senderName);
        assertTrue(messages.get(2).content.contains("다들 넘어오고 있어!"));
    }

    @Test
    @DisplayName("안드로이드/PC 카카오톡 텍스트 형식 파싱 검증")
    void testParseAndroidKakaoTalk() {
        String sample = "2024. 5. 12. 14:30, 김철수 : 사진\n" +
                "2024. 5. 12. 14:31, 박영희 : 내일 모임 장소 정해졌나요?\n" +
                "2024년 5월 12일 오후 2:35, 김철수 : 강남역 3번 출구 스타벅스입니다\n";

        List<ChatMigrationService.RawParsedMessage> messages = migrationService.parseText(sample);

        assertEquals(3, messages.size());
        assertEquals("김철수", messages.get(0).senderName);
        assertEquals("사진", messages.get(0).content);
        assertEquals(14, messages.get(0).timestamp.getHour());

        assertEquals("박영희", messages.get(1).senderName);

        assertEquals("김철수", messages.get(2).senderName);
        assertEquals(14, messages.get(2).timestamp.getHour());
        assertEquals(35, messages.get(2).timestamp.getMinute());
    }

    @Test
    @DisplayName("마이그레이션 미리보기 DTO 반환 검증")
    void testPreview() {
        String sample = "2024. 5. 12. 14:30, 김철수 : 안녕하세요\n" +
                "2024. 5. 12. 14:31, 박영희 : 반갑습니다\n";

        ChatMigrationPreviewResponse preview = migrationService.preview(sample);

        assertEquals(2, preview.getTotalParsed());
        assertEquals(2, preview.getParticipants().size());
        assertTrue(preview.getParticipants().containsKey("김철수"));
        assertTrue(preview.getParticipants().containsKey("박영희"));
        assertNotNull(preview.getStartDate());
        assertNotNull(preview.getEndDate());
        assertEquals(2, preview.getSampleMessages().size());
    }
}
