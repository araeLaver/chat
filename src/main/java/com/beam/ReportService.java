package com.beam;

import com.beam.dto.ReportRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReportService {

    private static final Logger logger = LoggerFactory.getLogger(ReportService.class);

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public ReportEntity submitReport(Long reporterId, ReportRequest request) {
        if (reporterId == null) {
            throw new IllegalArgumentException("신고자 정보가 필요합니다.");
        }

        if (request.getReportedUserId() != null && request.getReportedUserId().equals(reporterId)) {
            throw new IllegalArgumentException("자기 자신을 신고할 수 없습니다.");
        }

        ReportEntity report = new ReportEntity(
                reporterId,
                request.getReportedUserId(),
                request.getMessageId(),
                request.getRoomId(),
                request.getReason(),
                request.getDescription()
        );

        ReportEntity saved = reportRepository.save(report);
        logger.info("신고 접수 완료 - ID: {}, Reporter: {}, ReportedUser: {}, Reason: {}",
                saved.getId(), reporterId, request.getReportedUserId(), request.getReason());

        return saved;
    }

    public List<ReportEntity> getMyReports(Long reporterId) {
        return reportRepository.findByReporterIdOrderByCreatedAtDesc(reporterId);
    }

    public List<ReportEntity> getPendingReports() {
        return reportRepository.findByStatusOrderByCreatedAtDesc("PENDING");
    }

    @Transactional
    public ReportEntity reviewReport(Long reportId, String status, String actionTaken) {
        ReportEntity report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("신고 내역을 찾을 수 없습니다: " + reportId));

        report.setStatus(status);
        report.setActionTaken(actionTaken);
        report.setReviewedAt(LocalDateTime.now());

        return reportRepository.save(report);
    }
}
