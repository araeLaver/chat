package com.beam;

import com.beam.dto.ReportRequest;
import com.beam.util.AuthUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/reports")
@Tag(name = "Reports", description = "사용자 및 콘텐츠 신고 API (UGC 규정 준수)")
public class ReportController {

    @Autowired
    private ReportService reportService;

    @Autowired
    private JwtUtil jwtUtil;

    @Operation(summary = "사용자/메시지 신고 접수", description = "부적절하거나 유해한 사용자 또는 메시지를 신고합니다.")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "신고 접수 완료"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
        @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping
    public ResponseEntity<?> submitReport(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody ReportRequest request) {

        Long userId = AuthUtil.extractUserId(authHeader, jwtUtil);
        if (userId == null) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "인증 토큰이 유효하지 않습니다.");
            return ResponseEntity.status(401).body(error);
        }

        try {
            ReportEntity report = reportService.submitReport(userId, request);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("reportId", report.getId());
            response.put("message", "신고가 정상적으로 접수되었습니다. 검토 후 조치하겠습니다.");
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @Operation(summary = "내가 접수한 신고 목록 조회", description = "로그인한 사용자가 제출한 신고 내역을 확인합니다.")
    @GetMapping("/my")
    public ResponseEntity<?> getMyReports(@RequestHeader("Authorization") String authHeader) {
        Long userId = AuthUtil.extractUserId(authHeader, jwtUtil);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        List<ReportEntity> reports = reportService.getMyReports(userId);
        return ResponseEntity.ok(reports);
    }
}
