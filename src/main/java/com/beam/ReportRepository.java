package com.beam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReportRepository extends JpaRepository<ReportEntity, Long> {

    List<ReportEntity> findByReporterIdOrderByCreatedAtDesc(Long reporterId);

    List<ReportEntity> findByReportedUserIdOrderByCreatedAtDesc(Long reportedUserId);

    List<ReportEntity> findByStatusOrderByCreatedAtDesc(String status);

    @Query("SELECT COUNT(r) FROM ReportEntity r WHERE r.reportedUserId = :userId AND r.status = 'PENDING'")
    long countPendingReportsByReportedUserId(@Param("userId") Long userId);

    @Query("SELECT COUNT(r) FROM ReportEntity r WHERE r.status = 'PENDING'")
    long countAllPendingReports();
}
