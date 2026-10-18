package com.beam;

import com.beam.dto.ChatMigrationPreviewResponse;
import com.beam.util.AuthUtil;
import com.beam.util.ResponseHelper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/rooms/{roomId}/migration")
@Tag(name = "Chat Migration", description = "카카오톡/텔레그램 1초 대화 내역 마이그레이션 API")
public class ChatMigrationController {

    @Autowired
    private ChatMigrationService chatMigrationService;

    @Autowired
    private JwtUtil jwtUtil;

    @Operation(summary = "카카오톡 대화 가져오기 미리보기", description = "카카오톡 텍스트 파일을 분석하여 참여자 목록, 기간, 메시지 수, 샘플을 반환합니다.")
    @PostMapping(value = "/preview", consumes = {MediaType.APPLICATION_JSON_VALUE, MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<?> preview(
            @PathVariable Long roomId,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestBody(required = false) Map<String, String> body) {
        try {
            String text = extractText(file, body);
            if (text.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "분석할 대화 내용 텍스트가 비어있습니다."));
            }
            ChatMigrationPreviewResponse preview = chatMigrationService.preview(text);
            return ResponseEntity.ok(preview);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    @Operation(summary = "카카오톡 대화 가져오기 실행", description = "파싱된 대화 내역을 해당 채팅방에 과거 발신 시간과 작성자명을 보존하여 일괄 복원합니다.")
    @PostMapping(value = "/execute", consumes = {MediaType.APPLICATION_JSON_VALUE, MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<?> execute(
            @PathVariable Long roomId,
            @RequestHeader("Authorization") String token,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestBody(required = false) Map<String, String> body) {
        try {
            Long userId = AuthUtil.extractUserId(token, jwtUtil);
            String text = extractText(file, body);
            if (text.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "가져올 대화 내용 텍스트가 비어있습니다."));
            }
            Map<String, Object> result = chatMigrationService.executeMigration(roomId, userId, text);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ResponseHelper.errorFromException(e));
        }
    }

    private String extractText(MultipartFile file, Map<String, String> body) throws Exception {
        if (file != null && !file.isEmpty()) {
            return new String(file.getBytes(), StandardCharsets.UTF_8);
        }
        if (body != null && body.containsKey("text")) {
            return body.get("text");
        }
        return "";
    }
}
