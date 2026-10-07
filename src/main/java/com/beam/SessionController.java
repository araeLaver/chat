package com.beam;

import com.beam.util.AuthUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Active Device Sessions Controller (Telegram-style multi-device session management)
 */
@RestController
@RequestMapping("/api/v1/sessions")
@Tag(name = "Sessions", description = "활성 기기 및 세션 관리 API (텔레그램 스타일 멀티 디바이스 보안)")
@SecurityRequirement(name = "bearerAuth")
public class SessionController {

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @GetMapping
    @Operation(summary = "활성 세션 목록 조회", description = "현재 계정에 로그인된 모든 기기/세션 목록을 조회합니다.")
    public ResponseEntity<?> getActiveSessions(
            @RequestHeader("Authorization") String token) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);
        List<UserSessionEntity> sessions = userSessionRepository.findByUserIdOrderByLastActivityDesc(userId);

        List<Map<String, Object>> result = sessions.stream()
                .limit(20)
                .map(session -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", session.getId());
                    map.put("sessionId", session.getSessionId());
                    map.put("ipAddress", session.getIpAddress() != null ? session.getIpAddress() : "Unknown IP");
                    map.put("userAgent", session.getUserAgent() != null ? session.getUserAgent() : "BEAM Client");
                    map.put("isOnline", session.getIsOnline());
                    map.put("lastActivity", session.getLastActivity());
                    map.put("connectedAt", session.getConnectedAt());
                    return map;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
                "sessions", result,
                "count", result.size()
        ));
    }

    @DeleteMapping("/{sessionId}")
    @Transactional
    @Operation(summary = "특정 기기 세션 원격 종료", description = "선택한 기기 세션을 즉시 종료합니다.")
    public ResponseEntity<?> terminateSession(
            @PathVariable Long sessionId,
            @RequestHeader("Authorization") String token) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);

        UserSessionEntity session = userSessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found or unauthorized"));

        session.setIsOnline(false);
        session.setDisconnectedAt(LocalDateTime.now());
        userSessionRepository.save(session);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Device session terminated successfully",
                "sessionId", sessionId
        ));
    }

    @DeleteMapping("/others")
    @Transactional
    @Operation(summary = "현재 기기를 제외한 모든 세션 종료", description = "현재 세션을 제외한 다른 모든 기기의 연결을 일괄 해제합니다.")
    public ResponseEntity<?> terminateAllOtherSessions(
            @RequestParam(required = false, defaultValue = "current") String currentSessionId,
            @RequestHeader("Authorization") String token) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);
        int terminatedCount = userSessionRepository.terminateOtherSessions(userId, currentSessionId);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "All other sessions terminated",
                "terminatedCount", terminatedCount
        ));
    }
}
