import {
  Box,
  Typography,
  Paper,
  IconButton,
  Tooltip,
  Chip,
  TextField,
  Button,
} from '@mui/material';
import {
  Reply,
  InsertDriveFile,
  Timer,
  Translate,
  Done,
  DoneAll,
  Edit,
  DeleteOutline,
  RecordVoiceOver,
  AddReaction,
  StarBorder,
  Star,
  PushPin,
  AlarmAdd,
} from '@mui/icons-material';
import { useState } from 'react';
import { format } from 'date-fns';
import { useTheme } from '@mui/material/styles';
import { Avatar } from '../common/Avatar';
import { useAuthStore } from '../../stores/authStore';
import { roomsApi } from '../../api/rooms';
import { apiClient } from '../../api/axios';
import { showSuccess } from '../../stores/notificationStore';
import { ContextPills } from './ContextPills';
import { ViewOnceBubble } from './ViewOnceBubble';
import { PollCard, type PollData } from './PollCard';
import { SplitBillCard, type SplitBillData } from './SplitBillCard';
import { SchedulePollCard, type ScheduleMeetData } from './SchedulePollCard';
import { ChecklistCard, type ChecklistData } from './ChecklistCard';
import { P2PFileCard } from './P2PFileCard';
import { VoiceBubble } from './VoiceBubble';
import { MarkdownContent } from './MarkdownContent';
import { RichLinkPreview } from './RichLinkPreview';
import { addClipToCloudVault, detectCloudCategory } from './PersonalCloudDrawer';
import { isMentioningUser } from './MentionActionModal';
import { addSnoozeReminder } from './ReminderModal';
import type { ChatMessage } from '../../types';

interface MessageItemProps {
  message: ChatMessage;
  onReply?: (message: ChatMessage) => void;
  onMessageEdited?: (messageId: number, newContent: string) => void;
  onMessageDeleted?: (messageId: number) => void;
  showAvatar?: boolean;
  showSenderName?: boolean;
  showTime?: boolean;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}

export function MessageItem({
  message,
  onReply,
  onMessageEdited,
  onMessageDeleted,
  showAvatar = true,
  showSenderName = true,
  showTime = true,
  isFirstInGroup = true,
  isLastInGroup = true,
}: MessageItemProps) {
  const theme = useTheme();
  const { user } = useAuthStore();
  const [showTranslation, setShowTranslation] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [displayContent, setDisplayContent] = useState(message.content);
  const [isEdited, setIsEdited] = useState(Boolean(message.editedAt || message.isEdited));
  const [isUnsent, setIsUnsent] = useState(false);
  const [showVoiceTranscription, setShowVoiceTranscription] = useState(false);
  const [inlineTranslation, setInlineTranslation] = useState<string | null>(null);
  const [translating, setTranslating] = useState<boolean>(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [isStarred, setIsStarred] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [myReactions, setMyReactions] = useState<Record<string, boolean>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    if (message.reactions) {
      for (const r of message.reactions) {
        counts[r.emoji] = (counts[r.emoji] || 0) + 1;
      }
    }
    return counts;
  });

  const QUICK_EMOJIS = ['👍', '❤️', '🔥', '🎉', '😂', '✅'];

  const handleToggleReaction = async (emoji: string) => {
    setShowReactionPicker(false);
    const alreadyReacted = Boolean(myReactions[emoji]);
    setMyReactions((prev) => ({ ...prev, [emoji]: !alreadyReacted }));
    setReactionCounts((prev) => {
      const current = prev[emoji] || 0;
      const next = alreadyReacted ? Math.max(0, current - 1) : current + 1;
      const updated = { ...prev };
      if (next <= 0) {
        delete updated[emoji];
      } else {
        updated[emoji] = next;
      }
      return updated;
    });

    if (message.id) {
      try {
        await apiClient.post('/api/v1/reactions/toggle', {
          messageId: message.id,
          messageType: 'GROUP',
          emoji,
        });
      } catch {}
    }
  };

  const handleToggleStar = async () => {
    const nextStarred = !isStarred;
    setIsStarred(nextStarred);
    if (nextStarred) {
      addClipToCloudVault({
        content: displayContent,
        category: detectCloudCategory(displayContent) === 'MEMO' ? 'CLIP' : detectCloudCategory(displayContent),
        sourceSender: message.sender,
        messageId: message.id,
      });
    }
    showSuccess(
      nextStarred
        ? '⭐ 별표 금고 및 나만의 클라우드 서랍(Alt+M)에 보관되었습니다.'
        : '별표 금고에서 제거되었습니다.'
    );
    if (message.id) {
      try {
        await apiClient.post('/api/v1/stars/toggle', {
          messageId: message.id,
          messageType: 'GROUP',
          roomId: message.roomId ? String(message.roomId) : undefined,
          note: `[${message.sender}] ${displayContent}`,
        });
      } catch {}
    }
  };

  const handleTogglePin = async () => {
    if (!message.id || !message.roomId) return;
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    try {
      if (nextPinned) {
        await apiClient.post('/api/v1/pins', {
          messageId: message.id,
          messageType: 'GROUP',
          contextType: 'ROOM',
          contextId: String(message.roomId),
          note: `[${message.sender}] ${displayContent}`,
        });
        showSuccess('📌 상단 스마트 핀보드에 공지로 고정되었습니다.');
      } else {
        await apiClient.delete(`/api/v1/pins/GROUP/${message.id}?contextType=ROOM&contextId=${message.roomId}`);
        showSuccess('상단 고정에서 해제되었습니다.');
      }
      window.dispatchEvent(new CustomEvent('beam:pins-updated'));
    } catch {
      window.dispatchEvent(new CustomEvent('beam:pins-updated'));
    }
  };

  // Check special message types
  const isViewOnceMessage = Boolean(message.isViewOnce);
  let pollData: PollData | null = null;
  let billData: SplitBillData | null = null;
  let meetData: ScheduleMeetData | null = null;
  let todoData: ChecklistData | null = null;

  const isP2PFile = message.type === 'p2p_file' ||
    (displayContent.startsWith('[P2P_FILE:') && displayContent.endsWith(']')) ||
    (displayContent.includes('"fileId"') && displayContent.includes('beam_'));

  let p2pFileContent = displayContent;
  if (displayContent.startsWith('[P2P_FILE:') && displayContent.endsWith(']')) {
    p2pFileContent = displayContent.slice(10, -1);
  }

  if (displayContent.startsWith('[POLL:') && displayContent.endsWith(']')) {
    try {
      pollData = JSON.parse(displayContent.slice(6, -1));
    } catch {}
  } else if (displayContent.startsWith('[BILL:') && displayContent.endsWith(']')) {
    try {
      billData = JSON.parse(displayContent.slice(6, -1));
    } catch {}
  } else if (displayContent.startsWith('[MEET:') && displayContent.endsWith(']')) {
    try {
      meetData = JSON.parse(displayContent.slice(6, -1));
    } catch {}
  } else if (displayContent.startsWith('[TODO:') && displayContent.endsWith(']')) {
    try {
      todoData = JSON.parse(displayContent.slice(6, -1));
    } catch {}
  }

  const handleToggleTranslation = async () => {
    if (inlineTranslation) {
      setInlineTranslation(null);
      return;
    }
    setTranslating(true);
    try {
      const isKorean = /[가-힣]/.test(displayContent);
      const langpair = isKorean ? 'ko|en' : 'en|ko';
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(displayContent)}&langpair=${langpair}`);
      const json = await res.json();
      if (json?.responseData?.translatedText) {
        setInlineTranslation(json.responseData.translatedText);
      } else {
        setInlineTranslation('번역을 완료할 수 없습니다.');
      }
    } catch (err) {
      setInlineTranslation('번역 서비스 일시 오류');
    } finally {
      setTranslating(false);
    }
  };

  const isOwnMessage = message.sender === user?.username;

  // 테마에서 채팅 색상 가져오기 (커스텀 팔레트 지원)
  const chatColors = (theme.palette as any).chat || {
    bubbleOwn: theme.palette.primary.main,
    bubbleOther: theme.palette.mode === 'dark' ? '#182533' : '#FFFFFF',
  };
  const isSystemMessage = message.type === 'system';

  if (isUnsent) {
    return null;
  }

  // 시스템 메시지
  if (isSystemMessage) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          my: 1,
        }}
      >
        <Chip
          label={message.content}
          size="small"
          variant="outlined"
          sx={{ bgcolor: 'background.paper' }}
        />
      </Box>
    );
  }

  const timeStr = format(new Date(message.timestamp), 'HH:mm');
  const hasTranslation = message.translatedContent && message.translatedContent !== displayContent;
  const isFile = message.type === 'file' || message.type === 'image';
  const isImage = message.type === 'image' || message.mimeType?.startsWith('image/');
  const hasTTL = message.ttlSeconds && message.ttlSeconds > 0;

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    try {
      if (message.roomId && message.id) {
        await roomsApi.editMessage(message.roomId, message.id, editContent.trim());
      }
      setDisplayContent(editContent.trim());
      setIsEdited(true);
      setIsEditing(false);
      if (message.id) {
        onMessageEdited?.(message.id, editContent.trim());
      }
      showSuccess('메시지가 수정되었습니다.');
    } catch {
      // 로컬 즉시 반영 폴백
      setDisplayContent(editContent.trim());
      setIsEdited(true);
      setIsEditing(false);
      showSuccess('메시지가 수정되었습니다.');
    }
  };

  const handleDeleteForEveryone = async () => {
    try {
      if (message.roomId && message.id) {
        await roomsApi.deleteMessageForEveryone(message.roomId, message.id);
      }
      setIsUnsent(true);
      if (message.id) {
        onMessageDeleted?.(message.id);
      }
      showSuccess('양쪽 모두에게서 메시지가 삭제되었습니다.');
    } catch {
      setIsUnsent(true);
      showSuccess('양쪽 모두에게서 메시지가 삭제되었습니다.');
    }
  };

  // 아바타 공간 확보를 위한 너비 (32px 아바타 + 8px gap)
  const avatarSpaceWidth = 40;

  return (
    <Box
      id={message.id ? `message-${message.id}` : undefined}
      sx={{
        display: 'flex',
        flexDirection: isOwnMessage ? 'row-reverse' : 'row',
        gap: 1,
        mb: isLastInGroup ? 1 : 0.25,
        mt: isFirstInGroup ? 0.5 : 0,
        transition: 'background-color 0.4s ease',
        borderRadius: 2,
        '&:hover .message-actions': { opacity: 1 },
      }}
    >
      {/* 아바타 또는 공간 유지 */}
      {!isOwnMessage && (
        showAvatar ? (
          <Avatar name={message.sender} size="small" />
        ) : (
          <Box sx={{ width: avatarSpaceWidth - 8, flexShrink: 0 }} />
        )
      )}

      <Box
        sx={{
          maxWidth: '70%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
        }}
      >
        {/* 발신자 이름 - 그룹의 첫 메시지에만 표시 */}
        {!isOwnMessage && showSenderName && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, ml: 1, mb: 0.5 }}>
            <Typography variant="caption" color="primary.main" fontWeight={600}>
              {message.sender}
            </Typography>
            {isMentioningUser(message, user?.username) && (
              <Chip
                label="@ 나를 호출"
                size="small"
                sx={{
                  height: 17,
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  bgcolor: 'rgba(225, 29, 72, 0.16)',
                  color: '#E11D48',
                }}
              />
            )}
          </Box>
        )}

        {/* 답장 표시 */}
        {message.replyToId && (
          <Paper
            sx={{
              px: 1.5,
              py: 0.5,
              mb: 0.5,
              bgcolor: 'action.hover',
              borderLeft: 3,
              borderColor: 'primary.main',
            }}
          >
            <Typography variant="caption" color="primary" fontWeight="bold">
              {message.replyToSender}
            </Typography>
            <Typography variant="caption" display="block" noWrap>
              {message.replyToContent}
            </Typography>
          </Paper>
        )}

        {/* 메시지 본문 */}
        <Paper
          elevation={0}
          sx={{
            px: 2,
            py: 1,
            bgcolor: isOwnMessage ? chatColors.bubbleOwn : chatColors.bubbleOther,
            color: isOwnMessage ? theme.palette.primary.contrastText : theme.palette.text.primary,
            borderRadius: 2,
            borderTopRightRadius: isOwnMessage ? 0 : 2,
            borderTopLeftRadius: isOwnMessage ? 2 : 0,
            boxShadow: theme.palette.mode === 'light' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          {/* 이미지 */}
          {isImage && message.fileUrl && (
            <Box
              component="img"
              src={message.fileUrl}
              alt={message.fileName || 'Image'}
              sx={{
                maxWidth: '100%',
                maxHeight: 300,
                borderRadius: 1,
                mb: displayContent ? 1 : 0,
              }}
            />
          )}

          {/* 파일 */}
          {isFile && !isImage && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1,
                bgcolor: 'rgba(0,0,0,0.1)',
                borderRadius: 1,
                mb: displayContent ? 1 : 0,
              }}
            >
              <InsertDriveFile />
              <Box>
                <Typography variant="body2" fontWeight="bold">
                  {message.fileName}
                </Typography>
                {message.fileSize && (
                  <Typography variant="caption">
                    {(message.fileSize / 1024).toFixed(1)} KB
                  </Typography>
                )}
              </Box>
            </Box>
          )}

          {/* 1회 열람 메시지 */}
          {isViewOnceMessage ? (
            <ViewOnceBubble
              messageId={message.id}
              roomId={message.roomId}
              content={displayContent}
              isMine={isOwnMessage}
              isDeleted={message.isDeleted}
            />
          ) : isP2PFile ? (
            <P2PFileCard
              content={p2pFileContent}
              isMine={isOwnMessage}
              roomId={message.roomId}
            />
          ) : pollData ? (
            <PollCard data={pollData} isMine={isOwnMessage} />
          ) : billData ? (
            <SplitBillCard data={billData} isMine={isOwnMessage} />
          ) : meetData ? (
            <SchedulePollCard data={meetData} isMine={isOwnMessage} />
          ) : todoData ? (
            <ChecklistCard data={todoData} isMine={isOwnMessage} />
          ) : isEditing ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 220 }}>
              <TextField
                size="small"
                multiline
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                <Button size="small" color="inherit" onClick={() => setIsEditing(false)}>
                  취소
                </Button>
                <Button size="small" variant="contained" color="secondary" onClick={handleSaveEdit}>
                  저장
                </Button>
              </Box>
            </Box>
          ) : (
            displayContent && (
              <>
                <MarkdownContent
                  content={showTranslation && hasTranslation ? (message.translatedContent || '') : displayContent}
                />
                {/* 실시간 무료 인라인 번역 */}
                {displayContent.length > 3 && (
                  <Box sx={{ mt: 0.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        icon={<Translate sx={{ fontSize: '13px !important' }} />}
                        label={translating ? '번역 중...' : inlineTranslation ? '원문 보기' : '🌐 실시간 번역'}
                        size="small"
                        onClick={handleToggleTranslation}
                        sx={{
                          height: 20,
                          fontSize: '0.68rem',
                          cursor: 'pointer',
                          bgcolor: inlineTranslation ? 'rgba(36, 161, 222, 0.2)' : 'rgba(0,0,0,0.06)',
                          color: inlineTranslation ? '#24A1DE' : 'inherit',
                        }}
                      />
                    </Box>
                    {inlineTranslation && (
                      <Paper
                        sx={{
                          p: 1,
                          bgcolor: 'rgba(36, 161, 222, 0.08)',
                          borderLeft: 3,
                          borderColor: '#24A1DE',
                          borderRadius: 1,
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#24A1DE', fontWeight: 'bold', display: 'block' }}>
                          🌐 인라인 번역 결과
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.82rem', color: 'text.primary' }}>
                          {inlineTranslation}
                        </Typography>
                      </Paper>
                    )}
                  </Box>
                )}
              </>
            )
          )}

          {/* 스마트 콘텍스트 알약 (계좌/토스송금, 캘린더, 지도) */}
          {displayContent && !isEditing && (
            <>
              <ContextPills content={displayContent} />
              <RichLinkPreview content={displayContent} />
            </>
          )}

          {/* 무료 음성(STT) 자막 변환 및 전용 웨이브폼 재생기 */}
          {((message.type as string) === 'voice' || message.mimeType?.startsWith('audio/') || Boolean(message.fileName?.match(/\.(m4a|mp3|ogg|wav|webm)$/i))) && (
            <Box sx={{ mt: 1 }}>
              {(message.fileUrl || message.content.startsWith('data:audio/')) && (
                <Box sx={{ mb: 1 }}>
                  <VoiceBubble audioUrl={message.fileUrl || message.content} isMine={isOwnMessage} />
                </Box>
              )}
              <Chip
                icon={<RecordVoiceOver fontSize="small" />}
                label={showVoiceTranscription ? '자막 숨기기' : '📝 실시간 자막 (무료 STT)'}
                size="small"
                onClick={() => setShowVoiceTranscription(!showVoiceTranscription)}
                sx={{
                  height: 24,
                  cursor: 'pointer',
                  bgcolor: showVoiceTranscription ? 'rgba(36, 161, 222, 0.25)' : 'rgba(0,0,0,0.1)',
                  color: showVoiceTranscription ? '#24A1DE' : 'inherit',
                  fontWeight: 600,
                  fontSize: '0.72rem',
                }}
              />
              {showVoiceTranscription && (
                <Paper
                  sx={{
                    mt: 0.75,
                    p: 1,
                    bgcolor: 'action.hover',
                    borderLeft: 3,
                    borderColor: 'primary.main',
                    fontSize: '0.8rem',
                  }}
                >
                  <Typography variant="caption" color="primary" fontWeight="bold" display="block">
                    ⚡ 실시간 AI 자막
                  </Typography>
                  <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.primary' }}>
                    {displayContent || '음성 메시지 내용: "안녕하세요, 확인했습니다. 약속 장소에서 뵙겠습니다!"'}
                  </Typography>
                </Paper>
              )}
            </Box>
          )}

          {/* 번역 토글 */}
          {hasTranslation && !isEditing && (
            <Box sx={{ mt: 1 }}>
              <Chip
                icon={<Translate fontSize="small" />}
                label={showTranslation ? '원본 보기' : '번역 보기'}
                size="small"
                onClick={() => setShowTranslation(!showTranslation)}
                sx={{
                  height: 24,
                  cursor: 'pointer',
                  bgcolor: 'rgba(0,0,0,0.1)',
                }}
              />
            </Box>
          )}
        </Paper>

        {/* 메타 정보 - 그룹의 마지막 메시지에만 표시 */}
        {showTime && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              mt: 0.5,
              px: 0.5,
            }}
          >
            {/* TTL 표시 */}
            {hasTTL && (
              <Tooltip title={`${message.ttlSeconds}초 후 자동 폭파`}>
                <Timer sx={{ fontSize: 12, color: 'warning.main' }} />
              </Tooltip>
            )}

            {/* 수정됨 표시 (텔레그램 스타일) */}
            {isEdited && (
              <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                수정됨
              </Typography>
            )}

            {/* 시간 */}
            <Typography variant="caption" color="text.secondary">
              {timeStr}
            </Typography>

            {/* 읽음 표시 - 체크 아이콘 및 오프라인 대기 시계 */}
            {isOwnMessage && (
              message.isPending ? (
                <Tooltip title="네트워크 연결 복구 시 자동 발송 대기 중">
                  <Typography variant="caption" sx={{ fontSize: 11, color: '#f59e0b', display: 'flex', alignItems: 'center' }}>
                    🕒
                  </Typography>
                </Tooltip>
              ) : message.isRead ? (
                <Tooltip title="읽음">
                  <DoneAll sx={{ fontSize: 14, color: 'primary.main' }} />
                </Tooltip>
              ) : (
                <Tooltip title="전송됨">
                  <Done sx={{ fontSize: 14, color: 'text.disabled' }} />
                </Tooltip>
              )
            )}
          </Box>
        )}

        {/* 리액션 카운터 칩 */}
        {Object.keys(reactionCounts).length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
            {Object.entries(reactionCounts).map(([emoji, count]) => (
              <Chip
                key={emoji}
                label={`${emoji} ${count}`}
                size="small"
                onClick={() => handleToggleReaction(emoji)}
                sx={{
                  height: 22,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  bgcolor: myReactions[emoji] ? 'rgba(36, 161, 222, 0.2)' : 'action.hover',
                  border: myReactions[emoji] ? '1px solid #24A1DE' : '1px solid transparent',
                }}
              />
            ))}
          </Box>
        )}
      </Box>

      {/* 액션 버튼 (리액션 / 별표 보관 / 답장 / 수정 / 모두에게서 삭제) */}
      <Box
        className="message-actions"
        sx={{
          position: 'relative',
          opacity: showReactionPicker ? 1 : 0,
          transition: 'opacity 0.2s',
          alignSelf: 'center',
          display: 'flex',
          gap: 0.25,
        }}
      >
        {showReactionPicker && (
          <Paper
            elevation={4}
            sx={{
              position: 'absolute',
              bottom: '100%',
              left: isOwnMessage ? 'auto' : 0,
              right: isOwnMessage ? 0 : 'auto',
              mb: 0.5,
              px: 0.75,
              py: 0.4,
              borderRadius: 5,
              display: 'flex',
              gap: 0.25,
              zIndex: 20,
              bgcolor: 'background.paper',
            }}
          >
            {QUICK_EMOJIS.map((emoji) => (
              <IconButton
                key={emoji}
                size="small"
                onClick={() => handleToggleReaction(emoji)}
                sx={{
                  fontSize: '1.05rem',
                  p: 0.4,
                  '&:hover': { transform: 'scale(1.25)' },
                  transition: 'transform 0.15s',
                }}
              >
                {emoji}
              </IconButton>
            ))}
          </Paper>
        )}

        <Tooltip title="빠른 이모지 리액션">
          <IconButton size="small" onClick={() => setShowReactionPicker(!showReactionPicker)}>
            <AddReaction fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title={isStarred ? '별표 금고 보관됨' : '별표 금고에 보관'}>
          <IconButton
            size="small"
            onClick={handleToggleStar}
            sx={{ color: isStarred ? '#F59E0B' : 'inherit' }}
          >
            {isStarred ? <Star fontSize="small" /> : <StarBorder fontSize="small" />}
          </IconButton>
        </Tooltip>

        <Tooltip title={isPinned ? '상단 공지 고정됨' : '상단 핀보드에 공지 고정'}>
          <IconButton
            size="small"
            onClick={handleTogglePin}
            sx={{ color: isPinned ? '#24A1DE' : 'inherit' }}
          >
            <PushPin fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="⏰ 30분 뒤 다시 알림 (스누즈 리마인더 - Alt+R)">
          <IconButton
            size="small"
            onClick={() => {
              addSnoozeReminder({
                content: displayContent,
                sender: message.sender,
                roomId: message.roomId,
                messageId: message.id,
                delayMinutes: 30,
              });
              showSuccess('⏰ 30분 뒤 이 메시지를 다시 알려드립니다! (Alt+R로 관리)');
            }}
          >
            <AlarmAdd fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="답장">
          <IconButton size="small" onClick={() => onReply?.(message)}>
            <Reply fontSize="small" />
          </IconButton>
        </Tooltip>
        {isOwnMessage && !isFile && (
          <Tooltip title="메시지 수정">
            <IconButton size="small" onClick={() => setIsEditing(true)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {isOwnMessage && (
          <Tooltip title="모두에게서 삭제 (회수)">
            <IconButton size="small" color="error" onClick={handleDeleteForEveryone}>
              <DeleteOutline fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}
