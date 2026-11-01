import React, { useState, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  IconButton,
  Paper,
  Chip,
  Button,
  Tooltip,
} from '@mui/material';
import {
  Close,
  AlternateEmail,
  Bolt,
  Launch,
  Reply,
  NotificationsActive,
} from '@mui/icons-material';
import { format } from 'date-fns';
import type { ChatMessage } from '../../types';
import { showSuccess } from '../../stores/notificationStore';

interface MentionActionModalProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  currentUsername?: string;
  onJumpToMessage?: (messageId: number) => void;
  onQuickReply?: (replyText: string) => void;
}

export function isMentioningUser(msg: ChatMessage, currentUsername?: string): boolean {
  const text = (msg.content || '').toLowerCase();
  if (text.includes('@전체') || text.includes('@all') || text.includes('@here') || text.includes('@채널')) {
    return true;
  }
  if (currentUsername) {
    const uname = currentUsername.toLowerCase();
    if (text.includes(`@${uname}`) || msg.replyToSender === currentUsername) {
      return true;
    }
  }
  return false;
}

export function classifyActionItem(msg: ChatMessage): { label: string; color: string; summary: string } | null {
  const text = msg.content || '';
  if (text.startsWith('[POLL:') && text.endsWith(']')) {
    try {
      const parsed = JSON.parse(text.slice(6, -1));
      return {
        label: '📊 실시간 투표',
        color: '#8B5CF6',
        summary: `투표 진행 중: "${parsed.question || '항목을 선택해주세요'}"`,
      };
    } catch {
      return { label: '📊 실시간 투표', color: '#8B5CF6', summary: '실시간 그룹 투표가 진행 중입니다.' };
    }
  }
  if (text.startsWith('[BILL:') && text.endsWith(']')) {
    try {
      const parsed = JSON.parse(text.slice(6, -1));
      return {
        label: '💸 1/N 정산 요청',
        color: '#F59E0B',
        summary: `${parsed.title || '더치페이 정산'} — 1인당 ${(parsed.perPerson || 0).toLocaleString()}원`,
      };
    } catch {
      return { label: '💸 1/N 정산 요청', color: '#F59E0B', summary: '더치페이 정산 요청이 있습니다.' };
    }
  }
  if (text.startsWith('[P2P_FILE:') || msg.type === 'p2p_file') {
    return {
      label: '⚡ 다이렉트 파일 빔',
      color: '#10B981',
      summary: 'P2P 무제한 다이렉트 파일 전송 세션',
    };
  }
  if (/(국민|신한|우리|하나|농협|카카오뱅크|토스뱅크|\d{3,6}-\d{2,6}-\d{3,8})/.test(text)) {
    return {
      label: '💳 계좌/송금 안내',
      color: '#0284C7',
      summary: text.slice(0, 90),
    };
  }
  if (/(회의|미팅|마감|제출|약속|내일\s*\d+시|오늘\s*\d+시)/.test(text)) {
    return {
      label: '📅 주요 일정/공지',
      color: '#EC4899',
      summary: text.slice(0, 90),
    };
  }
  return null;
}

export const MentionActionModal: React.FC<MentionActionModalProps> = ({
  open,
  onClose,
  messages,
  currentUsername,
  onJumpToMessage,
  onQuickReply,
}) => {
  const [activeTab, setActiveTab] = useState<'MENTIONS' | 'ACTIONS'>('MENTIONS');

  const mentionMessages = useMemo(() => {
    return messages
      .filter((m) => isMentioningUser(m, currentUsername))
      .slice()
      .reverse();
  }, [messages, currentUsername]);

  const actionItems = useMemo(() => {
    return messages
      .map((m) => ({ msg: m, meta: classifyActionItem(m) }))
      .filter((entry): entry is { msg: ChatMessage; meta: NonNullable<ReturnType<typeof classifyActionItem>> } =>
        Boolean(entry.meta)
      )
      .reverse();
  }, [messages]);

  const handleJump = (messageId?: number) => {
    if (!messageId || !onJumpToMessage) return;
    onClose();
    setTimeout(() => {
      onJumpToMessage(messageId);
    }, 150);
  };

  const handleQuickAck = (sender: string) => {
    if (!onQuickReply) return;
    onQuickReply(`@${sender} 네, 확인했습니다! 👍`);
    showSuccess(`@${sender}님에게 빠른 확인 답장을 보냈습니다.`);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: '#0F172A',
          color: '#fff',
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AlternateEmail sx={{ color: '#F43F5E' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>
              스마트 @멘션 & 미결 액션 인박스
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              나를 호출한 멘션과 놓치기 쉬운 투표·정산·일정을 한눈에 모아봅니다
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: 'background.default', minHeight: 340 }}>
        {/* 상단 탭 스위치 */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Button
            fullWidth
            variant={activeTab === 'MENTIONS' ? 'contained' : 'outlined'}
            startIcon={<AlternateEmail />}
            onClick={() => setActiveTab('MENTIONS')}
            sx={{
              borderRadius: 2,
              fontWeight: 800,
              textTransform: 'none',
              bgcolor: activeTab === 'MENTIONS' ? '#E11D48' : 'transparent',
              borderColor: activeTab === 'MENTIONS' ? '#E11D48' : 'divider',
              color: activeTab === 'MENTIONS' ? '#fff' : 'text.primary',
              '&:hover': {
                bgcolor: activeTab === 'MENTIONS' ? '#BE123C' : 'action.hover',
              },
            }}
          >
            나를 멘션/답장 ({mentionMessages.length})
          </Button>
          <Button
            fullWidth
            variant={activeTab === 'ACTIONS' ? 'contained' : 'outlined'}
            startIcon={<Bolt />}
            onClick={() => setActiveTab('ACTIONS')}
            sx={{
              borderRadius: 2,
              fontWeight: 800,
              textTransform: 'none',
              bgcolor: activeTab === 'ACTIONS' ? '#7C3AED' : 'transparent',
              borderColor: activeTab === 'ACTIONS' ? '#7C3AED' : 'divider',
              color: activeTab === 'ACTIONS' ? '#fff' : 'text.primary',
              '&:hover': {
                bgcolor: activeTab === 'ACTIONS' ? '#6D28D9' : 'action.hover',
              },
            }}
          >
            미결 투표·정산·일정 ({actionItems.length})
          </Button>
        </Box>

        {activeTab === 'MENTIONS' ? (
          mentionMessages.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <NotificationsActive sx={{ fontSize: 48, color: 'action.disabled', mb: 1 }} />
              <Typography variant="body1" fontWeight={700}>
                아직 나를 호출(@멘션)한 메시지가 없습니다.
              </Typography>
              <Typography variant="caption" color="text.disabled">
                대화창에서 @{currentUsername || '내이름'} 또는 @전체 로 호출된 메시지가 이곳에 자동 집계됩니다.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              {mentionMessages.map((msg, idx) => (
                <Paper
                  key={msg.id || idx}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderLeft: '4px solid #E11D48',
                    bgcolor: 'background.paper',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={`@${msg.sender}`}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          bgcolor: 'rgba(225, 29, 72, 0.14)',
                          color: '#E11D48',
                        }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {msg.timestamp ? format(new Date(msg.timestamp), 'MM/dd HH:mm') : ''}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {onQuickReply && msg.sender !== currentUsername && (
                        <Tooltip title="1초 확인 답장 보내기">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Reply sx={{ fontSize: 14 }} />}
                            onClick={() => handleQuickAck(msg.sender)}
                            sx={{
                              py: 0.1,
                              px: 1,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              borderRadius: 4,
                              textTransform: 'none',
                            }}
                          >
                            확인 답장
                          </Button>
                        </Tooltip>
                      )}
                      {msg.id && onJumpToMessage && (
                        <Tooltip title="대화 위치로 이동">
                          <IconButton size="small" color="primary" onClick={() => handleJump(msg.id)}>
                            <Launch sx={{ fontSize: 15 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Box>
                  <Typography variant="body2" sx={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>
                    {msg.content}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )
        ) : actionItems.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
            <Bolt sx={{ fontSize: 48, color: 'action.disabled', mb: 1 }} />
            <Typography variant="body1" fontWeight={700}>
              진행 중인 투표·정산·일정 액션이 없습니다.
            </Typography>
            <Typography variant="caption" color="text.disabled">
              방 안에서 생성된 실시간 투표, 1/N 더치페이, 송금 계좌, 주요 일정이 이곳에 자동 분류됩니다.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {actionItems.map(({ msg, meta }, idx) => (
              <Paper
                key={msg.id || idx}
                elevation={0}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderLeft: `4px solid ${meta.color}`,
                  bgcolor: 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={meta.label}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        bgcolor: `${meta.color}22`,
                        color: meta.color,
                      }}
                    />
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      {msg.sender}
                    </Typography>
                    <Typography variant="caption" color="text.disabled">
                      {msg.timestamp ? format(new Date(msg.timestamp), 'MM/dd HH:mm') : ''}
                    </Typography>
                  </Box>
                  {msg.id && onJumpToMessage && (
                    <Button
                      size="small"
                      endIcon={<Launch sx={{ fontSize: 13 }} />}
                      onClick={() => handleJump(msg.id)}
                      sx={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'none' }}
                    >
                      메시지로 이동
                    </Button>
                  )}
                </Box>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.84rem' }}>
                  {meta.summary}
                </Typography>
              </Paper>
            ))}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
