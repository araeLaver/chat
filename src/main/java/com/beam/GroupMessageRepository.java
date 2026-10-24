package com.beam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GroupMessageRepository extends JpaRepository<GroupMessageEntity, Long> {

    List<GroupMessageEntity> findByRoomIdAndIsDeletedFalseOrderByTimestampAsc(Long roomId);

    @Query("SELECT gm FROM GroupMessageEntity gm WHERE gm.roomId = :roomId AND gm.isDeleted = false AND (gm.isDelivered = true OR gm.isDelivered IS NULL) ORDER BY gm.timestamp ASC")
    List<GroupMessageEntity> findDeliveredMessagesByRoomId(@Param("roomId") Long roomId);

    @Query("SELECT gm FROM GroupMessageEntity gm WHERE gm.isDelivered = false AND gm.scheduledAt <= :now AND gm.isDeleted = false")
    List<GroupMessageEntity> findPendingScheduledMessages(@Param("now") LocalDateTime now);

    @Query("SELECT gm FROM GroupMessageEntity gm WHERE gm.roomId = :roomId AND gm.senderId = :senderId AND gm.isDelivered = false AND gm.isDeleted = false ORDER BY gm.scheduledAt ASC")
    List<GroupMessageEntity> findPendingScheduledMessagesByRoomAndSender(@Param("roomId") Long roomId, @Param("senderId") Long senderId);

    List<GroupMessageEntity> findTop100ByRoomIdAndIsDeletedFalseOrderByTimestampDesc(Long roomId);

    @Query("SELECT gm FROM GroupMessageEntity gm WHERE " +
           "gm.roomId = :roomId AND " +
           "gm.timestamp > :since AND " +
           "gm.isDeleted = false " +
           "ORDER BY gm.timestamp ASC")
    List<GroupMessageEntity> findMessagesSince(@Param("roomId") Long roomId,
                                                @Param("since") LocalDateTime since);

    @Query("SELECT COUNT(gm) FROM GroupMessageEntity gm WHERE " +
           "gm.roomId = :roomId AND " +
           "gm.timestamp > :since AND " +
           "gm.isDeleted = false")
    Integer countUnreadMessages(@Param("roomId") Long roomId,
                                  @Param("since") LocalDateTime since);

    // 만료된 그룹 메시지 삭제 (TTL 기능)
    @Modifying
    @Query("DELETE FROM GroupMessageEntity gm WHERE gm.expiresAt IS NOT NULL AND gm.expiresAt < :now")
    int deleteByExpiresAtBefore(@Param("now") LocalDateTime now);
}