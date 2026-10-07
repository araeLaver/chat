package com.beam;

import com.beam.dto.ReportRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReportService reportService;

    private ReportRequest request;

    @BeforeEach
    void setUp() {
        request = new ReportRequest(2L, 100L, "room-1", "SPAM", "스팸 메시지 발송");
    }

    @Test
    @DisplayName("신고 접수 성공")
    void submitReport_Success() {
        ReportEntity savedEntity = new ReportEntity(1L, 2L, 100L, "room-1", "SPAM", "스팸 메시지 발송");
        savedEntity.setId(10L);

        when(reportRepository.save(any(ReportEntity.class))).thenReturn(savedEntity);

        ReportEntity result = reportService.submitReport(1L, request);

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(10L);
        assertThat(result.getReporterId()).isEqualTo(1L);
        assertThat(result.getReportedUserId()).isEqualTo(2L);
        assertThat(result.getReason()).isEqualTo("SPAM");

        verify(reportRepository, times(1)).save(any(ReportEntity.class));
    }

    @Test
    @DisplayName("자기 자신 신고 시 예외 발생")
    void submitReport_SelfReport_ThrowsException() {
        request.setReportedUserId(1L);

        assertThatThrownBy(() -> reportService.submitReport(1L, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("자기 자신을 신고할 수 없습니다");

        verify(reportRepository, never()).save(any());
    }

    @Test
    @DisplayName("내 신고 목록 조회")
    void getMyReports_Success() {
        when(reportRepository.findByReporterIdOrderByCreatedAtDesc(1L))
                .thenReturn(Collections.singletonList(new ReportEntity(1L, 2L, 100L, "room-1", "SPAM", "test")));

        List<ReportEntity> reports = reportService.getMyReports(1L);

        assertThat(reports).hasSize(1);
        verify(reportRepository, times(1)).findByReporterIdOrderByCreatedAtDesc(1L);
    }
}
