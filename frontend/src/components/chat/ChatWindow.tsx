import { useState, useEffect, useMemo, useRef } from 'react';
import { Box, Typography, Paper, Button, Chip } from '@mui/material';
import { AutoAwesome, Devices, CloudDone, Alarm, Search } from '@mui/icons-material';
import { useRoomStore } from '../../stores/roomStore';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { ChatRoomHeader } from './ChatRoomHeader';
import { CatchUpModal } from './CatchUpModal';
import { ChatImportModal } from './ChatImportModal';
import { AiDigestModal } from './AiDigestModal';
import { CallModal } from './CallModal';
import { RoomInviteModal } from './RoomInviteModal';
import { GlobalSearchModal } from './GlobalSearchModal';
import { PinnedDashboard } from './PinnedDashboard';
import { StarredMessagesModal } from './StarredMessagesModal';
import { SmartReplyBar } from './SmartReplyBar';
import { ChatSnapshotModal } from './ChatSnapshotModal';
import { PersonalCloudDrawer } from './PersonalCloudDrawer';
import { MentionActionModal, isMentioningUser, classifyActionItem } from './MentionActionModal';
import { FocusModeModal, type FocusModeState } from './FocusModeModal';
import { RoomVaultDrawer } from './RoomVaultDrawer';
import { ReminderModal, loadReminders } from './ReminderModal';
import { ShortcutHelpModal } from './ShortcutHelpModal';
import { DeviceHandoffModal } from './DeviceHandoffModal';
import {
  BeamSuperDock,
  ROOM_VIBES,
  loadRoomVibe,
  saveRoomVibe,
  type RoomVibeId,
} from './BeamSuperDock';
import { useChat } from '../../hooks/useChat';
import { useAuthStore } from '../../stores/authStore';
import { webrtcCallManager } from '../../utils/webrtcCallManager';
import { offlineQueueManager } from '../../utils/offlineQueueManager';

export function ChatWindow() {
  const {
    rooms,
    currentRoomId,
    currentRoom,
    currentConversationId,
    currentConversation,
  } = useRoomStore();

  // 채팅방 또는 대화 ID
  const roomId = currentRoomId || currentConversationId;
  const title = currentRoom?.name || currentConversation?.otherUser?.username;

  const {
    messages,
    typingUsers,
    isConnected,
    sendMessage,
    sendFile,
    handleTyping,
    reloadHistory,
  } = useChat(roomId || undefined);

  const [isCatchUpOpen, setIsCatchUpOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isAiDigestOpen, setIsAiDigestOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isStarredVaultOpen, setIsStarredVaultOpen] = useState(false);
  const [isSnapshotOpen, setIsSnapshotOpen] = useState(false);
  const [isCloudDrawerOpen, setIsCloudDrawerOpen] = useState(false);
  const [isMentionCenterOpen, setIsMentionCenterOpen] = useState(false);
  const [isFocusModalOpen, setIsFocusModalOpen] = useState(false);
  const [isRoomVaultOpen, setIsRoomVaultOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [isShortcutHubOpen, setIsShortcutHubOpen] = useState(false);
  const [isSuperDockOpen, setIsSuperDockOpen] = useState(false);
  const [isHandoffOpen, setIsHandoffOpen] = useState(false);
  const [roomVibe, setRoomVibe] = useState<RoomVibeId>(() => loadRoomVibe(roomId || undefined));
  const [reminderCount, setReminderCount] = useState<number>(() => loadReminders().length);

  useEffect(() => {
    setRoomVibe(loadRoomVibe(roomId || undefined));
  }, [roomId]);

  const handleSelectRoomVibe = (nextVibe: RoomVibeId) => {
    setRoomVibe(nextVibe);
    if (roomId) {
      saveRoomVibe(String(roomId), nextVibe);
    }
  };
  const [focusState, setFocusState] = useState<FocusModeState>({
    isActive: false,
    statusLabel: '🔥 25분 뽀모도로 집중',
    autoReplyEnabled: true,
    autoReplyMessage: '현재 집중 업무 중입니다. 급한 용무는 멘션 남겨주시면 종료 후 즉시 회신드리겠습니다! 🔥',
    endTimeMs: null,
  });
  const [focusRemainingText, setFocusRemainingText] = useState<string>('');
  const autoRepliedRoomsRef = useRef<Set<string>>(new Set());
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsPrivacyMode((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setIsCloudDrawerOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setIsFocusModalOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setIsRoomVaultOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setIsRemindersOpen((prev) => !prev);
      } else if (e.altKey && e.key === '/') {
        e.preventDefault();
        setIsShortcutHubOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const syncReminders = () => setReminderCount(loadReminders().length);
    window.addEventListener('beam:reminders-updated', syncReminders);
    return () => window.removeEventListener('beam:reminders-updated', syncReminders);
  }, []);

  useEffect(() => {
    if (!focusState.isActive || !focusState.endTimeMs) {
      setFocusRemainingText('');
      return;
    }
    const updateTimer = () => {
      const diff = focusState.endTimeMs! - Date.now();
      if (diff <= 0) {
        setFocusState((prev) => ({ ...prev, isActive: false, endTimeMs: null }));
        setFocusRemainingText('');
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setFocusRemainingText(`${mins}분 ${secs < 10 ? '0' : ''}${secs}초 남음`);
    };
    updateTimer();
    const timerId = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timerId);
  }, [focusState.isActive, focusState.endTimeMs]);

  const handleScrollToMessage = (messageId: number) => {
    const el = document.getElementById(`message-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.backgroundColor = 'rgba(245, 158, 11, 0.22)';
      setTimeout(() => {
        el.style.backgroundColor = 'transparent';
      }, 1800);
    }
  };

  const [isOnline, setIsOnline] = useState(offlineQueueManager.isOnline());
  const [pendingCount, setPendingCount] = useState(offlineQueueManager.getPendingCount());

  useEffect(() => {
    return offlineQueueManager.subscribe((online, count) => {
      setIsOnline(online);
      setPendingCount(count);
    });
  }, []);

  const currentUser = useAuthStore((s) => s.user);

  // 스마트 딥포커스 부재중 자동 응답기 (방당 1회 쿨다운)
  useEffect(() => {
    if (!focusState.isActive || !focusState.autoReplyEnabled || !roomId || messages.length === 0) {
      return;
    }
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.sender === currentUser?.username || (lastMsg.content || '').startsWith('[🤖 자동 응답]')) {
      return;
    }
    const key = `${roomId}:${lastMsg.id || lastMsg.timestamp}`;
    if (autoRepliedRoomsRef.current.has(String(roomId)) || autoRepliedRoomsRef.current.has(key)) {
      return;
    }
    const isUrgentOrMention =
      isMentioningUser(lastMsg, currentUser?.username) ||
      /[?？]|언제|어디|가능|확인|급해|연락/.test(lastMsg.content || '');
    if (isUrgentOrMention) {
      autoRepliedRoomsRef.current.add(String(roomId));
      autoRepliedRoomsRef.current.add(key);
      sendMessage(`[🤖 자동 응답 | ${focusState.statusLabel}] ${focusState.autoReplyMessage}`, {
        isSilent: true,
      });
    }
  }, [messages, focusState, roomId, currentUser?.username, sendMessage]);

  const mentionActionCount = useMemo(() => {
    let count = 0;
    for (const m of messages) {
      if (isMentioningUser(m, currentUser?.username) || classifyActionItem(m)) {
        count++;
      }
    }
    return count;
  }, [messages, currentUser?.username]);

  const handleStartCall = (callType: 'VOICE' | 'VIDEO') => {
    if (!roomId) return;
    webrtcCallManager.startCall(
      callType,
      roomId,
      currentUser?.username || '나'
    );
  };

  // 선택된 방이 없는 경우 -> ✨ BEAM Live Command Hub (차세대 앱·웹 런칭 허브)
  if (!roomId) {
    const unreadRoomsCount = rooms.filter((r) => (r.unreadCount || 0) > 0).length;
    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3,
          overflowY: 'auto',
          background:
            'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.14), transparent 45%), radial-gradient(circle at 80% 80%, rgba(124, 58, 237, 0.14), transparent 45%)',
          bgcolor: 'background.default',
        }}
      >
        <Box sx={{ maxWidth: 560, width: '100%', textAlign: 'center' }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: 4,
              mx: 'auto',
              mb: 2,
              background: 'linear-gradient(135deg, #0284C7 0%, #7C3AED 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 28px rgba(56, 189, 248, 0.35)',
            }}
          >
            <AutoAwesome sx={{ fontSize: 34, color: '#fff' }} />
          </Box>

          <Chip
            label="APP & WEB NEXT-GEN MESSENGER"
            size="small"
            sx={{
              mb: 1.25,
              fontWeight: 800,
              fontSize: '0.68rem',
              letterSpacing: '0.06em',
              bgcolor: 'rgba(56, 189, 248, 0.14)',
              color: '#38BDF8',
            }}
          />

          <Typography variant="h5" fontWeight={900} sx={{ mb: 0.75 }}>
            안녕하세요, {currentUser?.username || 'BEAM 유저'}님 👋
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            참여 중인 대화방 <strong>{rooms.length}개</strong> • 안 읽은 방{' '}
            <strong style={{ color: '#F43F5E' }}>{unreadRoomsCount}개</strong> • 왼쪽에서 방을 선택하거나 아래 초연결 도구를 바로 실행하세요.
          </Typography>

          {/* 1초 퀵 런처 4대 카드 */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 1.25,
              mb: 3,
              textAlign: 'left',
            }}
          >
            <Paper
              elevation={0}
              onClick={() => setIsHandoffOpen(true)}
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                '&:hover': { borderColor: '#38BDF8', bgcolor: 'rgba(56, 189, 248, 0.06)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Devices sx={{ color: '#38BDF8', fontSize: 20 }} />
                <Typography variant="body2" fontWeight={800}>
                  📲 앱 ↔ 웹 0.1초 이어가기
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                설치·재인증 없이 QR 스캔으로 폰과 PC를 즉시 넘나드세요
              </Typography>
            </Paper>

            <Paper
              elevation={0}
              onClick={() => setIsCloudDrawerOpen(true)}
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                '&:hover': { borderColor: '#0EA5E9', bgcolor: 'rgba(14, 165, 233, 0.06)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <CloudDone sx={{ color: '#0EA5E9', fontSize: 20 }} />
                <Typography variant="body2" fontWeight={800}>
                  ☁️ 나만의 클라우드 서랍 (Alt+M)
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                계좌번호·할일·링크를 1초 만에 적어두고 대화방으로 전송
              </Typography>
            </Paper>

            <Paper
              elevation={0}
              onClick={() => setIsSearchOpen(true)}
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                '&:hover': { borderColor: '#A855F7', bgcolor: 'rgba(168, 85, 247, 0.06)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Search sx={{ color: '#A855F7', fontSize: 20 }} />
                <Typography variant="body2" fontWeight={800}>
                  🔍 Cmd+K 옴니 통합 검색
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                모든 채팅방의 대화·링크·파일을 0.1초 만에 한 번에 찾기
              </Typography>
            </Paper>

            <Paper
              elevation={0}
              onClick={() => setIsRemindersOpen(true)}
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                '&:hover': { borderColor: '#F59E0B', bgcolor: 'rgba(245, 158, 11, 0.06)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Alarm sx={{ color: '#F59E0B', fontSize: 20 }} />
                <Typography variant="body2" fontWeight={800}>
                  ⏰ 스누즈 리마인더 ({reminderCount})
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                바쁠 때 읽은 메시지를 30분 뒤 다시 알려주는 스마트 알림
              </Typography>
            </Paper>
          </Box>

          <Button
            variant="outlined"
            size="small"
            onClick={() => setIsShortcutHubOpen(true)}
            sx={{ borderRadius: 5, textTransform: 'none', fontWeight: 700, px: 2 }}
          >
            ⌨️ BEAM 33대 킬러 기능 & 단축키 허브 보기 (Alt+/)
          </Button>
        </Box>

        {/* 허브에서도 즉시 열리는 모달들 */}
        <DeviceHandoffModal open={isHandoffOpen} onClose={() => setIsHandoffOpen(false)} />
        <PersonalCloudDrawer open={isCloudDrawerOpen} onClose={() => setIsCloudDrawerOpen(false)} />
        <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
        <ReminderModal open={isRemindersOpen} onClose={() => setIsRemindersOpen(false)} />
        <ShortcutHelpModal
          open={isShortcutHubOpen}
          onClose={() => setIsShortcutHubOpen(false)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenCloudDrawer={() => setIsCloudDrawerOpen(true)}
          onOpenReminders={() => setIsRemindersOpen(true)}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        background: ROOM_VIBES[roomVibe]?.background || 'transparent',
        transition: 'background 0.35s ease',
      }}
    >
      {/* 채팅방 헤더 (모바일 웹·데스크톱 완벽 반응형 슬림 헤더) */}
      <ChatRoomHeader
        title={title || '채팅'}
        subtitle={currentRoom ? `${currentRoom.users?.length || 0}명 참여 중` : undefined}
        isOnline={currentConversation?.otherUser?.isOnline}
        typingUsers={typingUsers}
        onCatchUpClick={currentRoom ? () => setIsCatchUpOpen(true) : undefined}
        onVoiceCallClick={() => handleStartCall('VOICE')}
        onVideoCallClick={() => handleStartCall('VIDEO')}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacyMode={() => setIsPrivacyMode(!isPrivacyMode)}
        onMentionCenterClick={() => setIsMentionCenterOpen(true)}
        mentionActionCount={mentionActionCount}
        onRemindersClick={() => setIsRemindersOpen(true)}
        reminderCount={reminderCount}
        onHandoffClick={() => setIsHandoffOpen(true)}
        onSuperDockClick={() => setIsSuperDockOpen(true)}
        isFocusMode={focusState.isActive}
      />

      {/* 스마트 딥포커스(집중 모드) 활성 배너 */}
      {focusState.isActive && (
        <Box
          sx={{
            py: 0.65,
            px: 2,
            bgcolor: '#4C1D95',
            color: '#F5F3FF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.25,
            fontSize: '0.75rem',
            fontWeight: 700,
            zIndex: 8,
          }}
        >
          <span>{focusState.statusLabel} 가동 중</span>
          {focusRemainingText && <span>• ⏳ {focusRemainingText}</span>}
          <span>• {focusState.autoReplyEnabled ? '🤖 멘션/질문 자동 응답 ON' : '알림 무음'}</span>
          <Box
            component="span"
            onClick={() =>
              setFocusState((prev) => ({
                ...prev,
                isActive: false,
                endTimeMs: null,
              }))
            }
            sx={{
              ml: 1,
              px: 1,
              py: 0.15,
              borderRadius: 1,
              bgcolor: 'rgba(255,255,255,0.18)',
              cursor: 'pointer',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
            }}
          >
            해제
          </Box>
        </Box>
      )}

      {/* 프라이버시 실드 활성 안내 배너 */}
      {isPrivacyMode && (
        <Box
          sx={{
            py: 0.6,
            px: 2,
            bgcolor: '#065F46',
            color: '#ECFDF5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            fontSize: '0.75rem',
            fontWeight: 700,
            zIndex: 8,
          }}
        >
          <span>🕶️ 프라이버시 실드 작동 중 (주변 시선 차단)</span>
          <span>•</span>
          <span>마우스를 올린 말풍선만 선명하게 표시됩니다 (Alt+B 단축키로 즉시 해제)</span>
        </Box>
      )}

      {/* 스마트 멀티 핀보드 대시보드 */}
      <PinnedDashboard
        roomId={roomId}
        messages={messages}
        onScrollToMessage={handleScrollToMessage}
        onOpenInviteModal={currentRoom ? () => setIsInviteOpen(true) : undefined}
      />

      {/* Zero-Drop 오프라인 상태 및 자동 발송 대기 배너 */}
      {(!isOnline || pendingCount > 0) && (
        <Box
          sx={{
            py: 0.8,
            px: 2,
            bgcolor: !isOnline ? '#ef4444' : '#f59e0b',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
            fontSize: '0.78rem',
            fontWeight: 'bold',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            zIndex: 10,
          }}
        >
          <span>{!isOnline ? '📡 오프라인 상태' : '⚡ 오프라인 큐 동기화 중'}</span>
          <span>•</span>
          <span>
            {!isOnline
              ? `작성하신 메시지는 네트워크 복구 즉시 자동 발송됩니다 (대기: ${pendingCount}건)`
              : `대기 중인 ${pendingCount}건의 메시지를 서버로 자동 전송 중입니다...`}
          </span>
        </Box>
      )}

      {/* 메시지 목록 */}
      <Box
        sx={{
          flex: 1,
          overflow: 'hidden',
          ...(isPrivacyMode && {
            '& [id^="message-"] .MuiPaper-root': {
              filter: 'blur(6px)',
              transition: 'filter 0.18s ease',
            },
            '& [id^="message-"]:hover .MuiPaper-root': {
              filter: 'none',
            },
          }),
        }}
      >
        <MessageList
          messages={messages}
          roomId={roomId}
        />
      </Box>

      {/* 0.5초 원터치 문맥 인지 AI 스마트 답장 바 */}
      <SmartReplyBar
        messages={messages}
        currentUsername={currentUser?.username}
        onSelectReply={(replyText) => sendMessage(replyText)}
      />

      {/* 메시지 입력 */}
      <Paper
        elevation={2}
        sx={{
          borderRadius: 0,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <MessageInput
          onSendMessage={sendMessage}
          onSendFile={sendFile}
          onTyping={handleTyping}
          disabled={!isConnected}
        />
      </Paper>

      {/* 3초 AI 캐치업 모달 */}
      {currentRoom && (
        <CatchUpModal
          open={isCatchUpOpen}
          onClose={() => setIsCatchUpOpen(false)}
          roomId={currentRoom.id}
          roomName={currentRoom.name}
        />
      )}

      {/* 카카오톡 / 텔레그램 1초 대화 마이그레이션 모달 */}
      {currentRoom && (
        <ChatImportModal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          roomId={currentRoom.id}
          roomName={currentRoom.name}
          onImportSuccess={() => {
            if (reloadHistory) reloadHistory();
          }}
        />
      )}

      {/* AI 3줄 요약 & 액션 모달 */}
      <AiDigestModal
        roomId={currentRoom?.id || roomId || ''}
        isOpen={isAiDigestOpen}
        onClose={() => setIsAiDigestOpen(false)}
      />

      {/* WebRTC 보이스/페이스 라이브 실시간 통화 모달 */}
      <CallModal />

      {/* 1초 방 초대 QR 코드 및 딥링크 모달 */}
      {currentRoom && (
        <RoomInviteModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
          roomId={currentRoom.id}
          roomName={currentRoom.name}
        />
      )}

      {/* 옴니 통합 검색 모달 (Cmd+K) */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      {/* 나만의 별표 메시지 & 메모 금고 모달 */}
      <StarredMessagesModal
        open={isStarredVaultOpen}
        onClose={() => setIsStarredVaultOpen(false)}
        onJumpToMessage={handleScrollToMessage}
      />

      {/* 1초 안심 대화 캡처 & 개인정보 자동 모자이크 모달 */}
      <ChatSnapshotModal
        open={isSnapshotOpen}
        onClose={() => setIsSnapshotOpen(false)}
        roomName={title || '채팅방'}
        messages={messages}
      />

      {/* 1초 나만의 클라우드 서랍 (나와의 채팅 - Alt+M) */}
      <PersonalCloudDrawer
        open={isCloudDrawerOpen}
        onClose={() => setIsCloudDrawerOpen(false)}
        onSendToCurrentRoom={(content) => sendMessage(content)}
        onJumpToMessage={handleScrollToMessage}
      />

      {/* 스마트 @멘션 & 미결 액션 인박스 모달 */}
      <MentionActionModal
        open={isMentionCenterOpen}
        onClose={() => setIsMentionCenterOpen(false)}
        messages={messages}
        currentUsername={currentUser?.username}
        onJumpToMessage={handleScrollToMessage}
        onQuickReply={(replyText) => sendMessage(replyText)}
      />

      {/* 스마트 딥포커스 & 부재중 자동 응답기 모달 (Alt+D) */}
      <FocusModeModal
        open={isFocusModalOpen}
        onClose={() => setIsFocusModalOpen(false)}
        focusState={focusState}
        onUpdateFocusState={(next) => {
          autoRepliedRoomsRef.current.clear();
          setFocusState(next);
        }}
      />

      {/* 무료 무제한 방 서랍 & 1초 회의록/백업 익스포터 (Alt+G) */}
      <RoomVaultDrawer
        open={isRoomVaultOpen}
        onClose={() => setIsRoomVaultOpen(false)}
        roomName={title || '채팅방'}
        messages={messages}
        onJumpToMessage={handleScrollToMessage}
      />

      {/* 스마트 메시지 스누즈 & 리마인더 센터 (Alt+R) */}
      <ReminderModal
        open={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
        currentRoomId={roomId}
        onJumpToMessage={handleScrollToMessage}
      />

      {/* 파워유저 단축키 & 킬러 기능 커맨드 허브 (Alt+/) */}
      <ShortcutHelpModal
        open={isShortcutHubOpen}
        onClose={() => setIsShortcutHubOpen(false)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onTogglePrivacy={() => setIsPrivacyMode((prev) => !prev)}
        onOpenCloudDrawer={() => setIsCloudDrawerOpen(true)}
        onOpenFocusMode={() => setIsFocusModalOpen(true)}
        onOpenRoomVault={() => setIsRoomVaultOpen(true)}
        onOpenReminders={() => setIsRemindersOpen(true)}
        onOpenSnapshot={() => setIsSnapshotOpen(true)}
      />

      {/* BEAM 앱 ↔ 웹 0.1초 기기 이어가기 모달 */}
      <DeviceHandoffModal
        open={isHandoffOpen}
        onClose={() => setIsHandoffOpen(false)}
        roomId={roomId}
        roomName={title || '채팅방'}
      />

      {/* BEAM 슈퍼 도구함 & 대화방 공간 무드 테마 */}
      <BeamSuperDock
        open={isSuperDockOpen}
        onClose={() => setIsSuperDockOpen(false)}
        currentVibe={roomVibe}
        onSelectVibe={handleSelectRoomVibe}
        onHandoffClick={() => setIsHandoffOpen(true)}
        onAiDigestClick={currentRoom ? () => setIsAiDigestOpen(true) : undefined}
        onImportChatClick={currentRoom ? () => setIsImportOpen(true) : undefined}
        onSnapshotClick={() => setIsSnapshotOpen(true)}
        onRoomVaultClick={() => setIsRoomVaultOpen(true)}
        onCloudDrawerClick={() => setIsCloudDrawerOpen(true)}
        onMentionCenterClick={() => setIsMentionCenterOpen(true)}
        onFocusModeClick={() => setIsFocusModalOpen(true)}
        onRemindersClick={() => setIsRemindersOpen(true)}
        onInviteClick={currentRoom ? () => setIsInviteOpen(true) : undefined}
        onStarredVaultClick={() => setIsStarredVaultOpen(true)}
        onSearchClick={() => setIsSearchOpen(true)}
      />
    </Box>
  );
}
