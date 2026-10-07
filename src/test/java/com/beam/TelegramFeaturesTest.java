package com.beam;

import com.beam.exception.RoomException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("Telegram-Alternative Core Features Unit Tests")
class TelegramFeaturesTest {

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private RoomMemberRepository roomMemberRepository;

    @Mock
    private GroupMessageRepository groupMessageRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MessageEncryptionService encryptionService;

    @InjectMocks
    private RoomService roomService;

    private UserEntity ownerUser;

    @BeforeEach
    void setUp() {
        ownerUser = UserEntity.builder()
                .id(1L)
                .username("channel_owner")
                .displayName("Channel Owner")
                .password("hashed")
                .isActive(true)
                .build();
    }

    @Test
    @DisplayName("1. 방송 채널(CHANNEL) 생성 시 @handle 정규화 및 전달 방지 설정이 저장된다")
    void createBroadcastChannelWithHandle() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(ownerUser));
        when(roomRepository.save(any(RoomEntity.class))).thenAnswer(inv -> {
            RoomEntity r = inv.getArgument(0);
            r.setId(100L);
            return r;
        });

        RoomEntity created = roomService.createRoom(
                1L,
                "BEAM Official News",
                "Global announcements",
                RoomEntity.RoomType.CHANNEL,
                100000,
                "beam_news",
                true
        );

        assertThat(created.getRoomType()).isEqualTo(RoomEntity.RoomType.CHANNEL);
        assertThat(created.getHandle()).isEqualTo("@beam_news");
        assertThat(created.getDisableForwarding()).isTrue();
        assertThat(created.getMaxMembers()).isEqualTo(100000);
    }

    @Test
    @DisplayName("2. 방송 채널(CHANNEL)에서는 일반 구독자(MEMBER)가 메시지를 발송할 수 없고 관리자(OWNER/ADMIN)만 발송 가능하다")
    void channelOnlyAllowsOwnerOrAdminToPost() {
        RoomEntity channel = RoomEntity.builder()
                .roomName("Official Channel")
                .roomType(RoomEntity.RoomType.CHANNEL)
                .createdBy(1L)
                .maxMembers(100000)
                .build();
        channel.setId(100L);

        RoomMemberEntity subscriberMember = RoomMemberEntity.builder()
                .roomId(100L)
                .userId(2L)
                .role(RoomMemberEntity.MemberRole.MEMBER)
                .isActive(true)
                .build();

        when(roomRepository.findByIdAndIsActiveTrue(100L)).thenReturn(Optional.of(channel));
        when(roomMemberRepository.findByRoomIdAndUserIdAndIsActiveTrue(100L, 2L))
                .thenReturn(Optional.of(subscriberMember));

        assertThatThrownBy(() -> roomService.sendMessage(
                100L, 2L, "Unauthorized broadcast", GroupMessageEntity.MessageType.TEXT))
                .isInstanceOf(RoomException.class);
    }

    @Test
    @DisplayName("3. 비밀 채팅방(SECRET)에서 메시지 전송 시 자동으로 MessageSecurityType.SECRET 등급이 강제된다")
    void secretRoomForcesSecretMessageSecurityType() {
        RoomEntity secretRoom = RoomEntity.builder()
                .roomName("Top Secret Room")
                .roomType(RoomEntity.RoomType.SECRET)
                .createdBy(1L)
                .disableForwarding(true)
                .build();
        secretRoom.setId(200L);

        RoomMemberEntity ownerMember = RoomMemberEntity.builder()
                .roomId(200L)
                .userId(1L)
                .role(RoomMemberEntity.MemberRole.OWNER)
                .isActive(true)
                .build();

        when(roomRepository.findByIdAndIsActiveTrue(200L)).thenReturn(Optional.of(secretRoom));
        when(roomMemberRepository.findByRoomIdAndUserIdAndIsActiveTrue(200L, 1L))
                .thenReturn(Optional.of(ownerMember));
        when(groupMessageRepository.save(any(GroupMessageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        GroupMessageEntity savedMsg = roomService.sendMessage(
                200L, 1L, "Self-destructing message", GroupMessageEntity.MessageType.TEXT);

        assertThat(savedMsg.getSecurityType()).isEqualTo(MessageSecurityType.SECRET);
    }

    @Test
    @DisplayName("4. 저장된 메시지(Saved Messages) 조회 시 개인 클라우드 보관함이 없으면 자동 생성된다")
    void getOrCreateSavedMessagesRoomAutoCreates() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(ownerUser));
        when(roomRepository.findFirstByCreatedByAndRoomNameAndIsActiveTrue(1L, "Saved Messages"))
                .thenReturn(Optional.empty());
        when(roomRepository.save(any(RoomEntity.class))).thenAnswer(inv -> {
            RoomEntity r = inv.getArgument(0);
            r.setId(777L);
            return r;
        });

        RoomEntity savedMessages = roomService.getOrCreateSavedMessagesRoom(1L);

        assertThat(savedMessages.getId()).isEqualTo(777L);
        assertThat(savedMessages.getRoomName()).isEqualTo("Saved Messages");
        assertThat(savedMessages.getMaxMembers()).isEqualTo(1);
        verify(roomMemberRepository).save(any(RoomMemberEntity.class));
    }

    @Test
    @DisplayName("5. 메시지 실시간 수정(editMessage) 시 내용과 editedAt 타임스탬프가 업데이트된다")
    void editMessageUpdatesContentAndTimestamp() {
        GroupMessageEntity msg = GroupMessageEntity.builder()
                .roomId(100L)
                .senderId(1L)
                .content("Original text")
                .messageType(GroupMessageEntity.MessageType.TEXT)
                .isEncrypted(false)
                .build();
        msg.setId(501L);

        when(groupMessageRepository.findById(501L)).thenReturn(Optional.of(msg));
        when(groupMessageRepository.save(any(GroupMessageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        GroupMessageEntity edited = roomService.editMessage(100L, 501L, 1L, "Edited Telegram text");

        assertThat(edited.getContent()).isEqualTo("Edited Telegram text");
        assertThat(edited.getEditedAt()).isNotNull();
    }

    @Test
    @DisplayName("6. 양방향 메시지 완전 삭제(deleteMessageForEveryone) 시 발신자 또는 방 관리자가 영구 회수할 수 있다")
    void deleteMessageForEveryoneMarksDeleted() {
        GroupMessageEntity msg = GroupMessageEntity.builder()
                .roomId(100L)
                .senderId(1L)
                .content("Sensitive message to unsend")
                .messageType(GroupMessageEntity.MessageType.TEXT)
                .build();
        msg.setId(502L);

        RoomMemberEntity member = RoomMemberEntity.builder()
                .roomId(100L)
                .userId(1L)
                .role(RoomMemberEntity.MemberRole.MEMBER)
                .isActive(true)
                .build();

        when(groupMessageRepository.findById(502L)).thenReturn(Optional.of(msg));
        when(roomMemberRepository.findByRoomIdAndUserIdAndIsActiveTrue(100L, 1L))
                .thenReturn(Optional.of(member));

        roomService.deleteMessageForEveryone(100L, 502L, 1L);

        assertThat(msg.getIsDeleted()).isTrue();
        assertThat(msg.getDeletedAt()).isNotNull();
        verify(groupMessageRepository).save(msg);
    }
}
