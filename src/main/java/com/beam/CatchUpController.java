package com.beam;

import com.beam.dto.CatchUpResponse;
import com.beam.util.AuthUtil;
import com.beam.util.ResponseHelper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/rooms")
@RequiredArgsConstructor
@Tag(name = "CatchUp", description = "단톡방 3초 AI 캐치업 API")
public class CatchUpController {

    private final CatchUpService catchUpService;
    private final JwtUtil jwtUtil;

    @Operation(summary = "3초 AI 캐치업 요약 조회", description = "단톡방의 최근 대화 내용을 분석하여 3줄 요약, 액션 아이템, 주요 결정사항을 반환합니다.")
    @GetMapping("/{roomId}/catchup")
    public ResponseEntity<?> getRoomCatchUp(
            @PathVariable Long roomId,
            @RequestHeader("Authorization") String token) {
        Long userId = AuthUtil.extractUserId(token, jwtUtil);
        CatchUpResponse response = catchUpService.generateCatchUp(roomId, userId);
        return ResponseEntity.ok(response);
    }
}
