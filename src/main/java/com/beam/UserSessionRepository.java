package com.beam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserSessionRepository extends JpaRepository<UserSessionEntity, Long> {

    List<UserSessionEntity> findByUserIdAndIsOnlineTrueOrderByLastActivityDesc(Long userId);

    List<UserSessionEntity> findByUserIdOrderByLastActivityDesc(Long userId);

    Optional<UserSessionEntity> findByIdAndUserId(Long id, Long userId);

    Optional<UserSessionEntity> findBySessionIdAndUserId(String sessionId, Long userId);

    @Modifying
    @Query("UPDATE UserSessionEntity s SET s.isOnline = false, s.disconnectedAt = CURRENT_TIMESTAMP WHERE s.userId = :userId AND s.sessionId <> :currentSessionId AND s.isOnline = true")
    int terminateOtherSessions(@Param("userId") Long userId, @Param("currentSessionId") String currentSessionId);
}
