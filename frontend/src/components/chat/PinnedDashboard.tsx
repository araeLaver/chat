import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Chip,
  Collapse,
  IconButton,
  Button,
} from '@mui/material';
import {
  PushPin,
  HowToVote,
  AccountBalanceWallet,
  Schedule,
  KeyboardArrowDown,
  KeyboardArrowUp,
  Share,
  Campaign,
} from '@mui/icons-material';
import { apiClient } from '../../api/axios';
import type { ChatMessage } from '../../types';

interface ServerPinItem {
  id: number;
  messageId: number;
  note?: string;
}

interface PinnedDashboardProps {
  roomId?: string;
  messages: ChatMessage[];
  onScrollToMessage?: (messageId: number) => void;
  onOpenScheduledModal?: () => void;
  onOpenInviteModal?: () => void;
}

export const PinnedDashboard: React.FC<PinnedDashboardProps> = ({
  roomId,
  messages,
  onScrollToMessage,
  onOpenScheduledModal,
  onOpenInviteModal,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [serverPins, setServerPins] = useState<ServerPinItem[]>([]);

  const fetchServerPins = useCallback(async () => {
    if (!roomId) return;
    try {
      const res = await apiClient.get(`/api/v1/pins/ROOM/${roomId}`);
      setServerPins(res.data?.pinnedMessages || []);
    } catch {}
  }, [roomId]);

  useEffect(() => {
    fetchServerPins();
    const handler = () => fetchServerPins();
    window.addEventListener('beam:pins-updated', handler);
    return () => {
      window.removeEventListener('beam:pins-updated', handler);
    };
  }, [fetchServerPins]);

  // Extract pinned items
  const polls = messages.filter(
    (m) => (m.type as string) === 'POLL' || m.content?.startsWith('[POLL:')
  );
  const bills = messages.filter(
    (m) => (m.type as string) === 'BILL' || m.content?.startsWith('[BILL:')
  );
  const p2pFiles = messages.filter(
    (m) => (m.type as string) === 'P2P_FILE' || m.content?.startsWith('[P2P_FILE:')
  );

  const totalPinned = serverPins.length + polls.length + bills.length + p2pFiles.length;

  if (totalPinned === 0) {
    return null;
  }

  const latestPin = serverPins[0];
  const latestPoll = polls[polls.length - 1];
  const latestBill = bills[bills.length - 1];

  let parsedPollTitle = '';
  if (latestPoll) {
    try {
      const raw = latestPoll.content.startsWith('[POLL:')
        ? latestPoll.content.slice(6, -1)
        : latestPoll.content;
      const data = JSON.parse(raw);
      parsedPollTitle = data.title || '진행 중인 투표';
    } catch {
      parsedPollTitle = '진행 중인 투표';
    }
  }

  let parsedBillTitle = '';
  if (latestBill) {
    try {
      const raw = latestBill.content.startsWith('[BILL:')
        ? latestBill.content.slice(6, -1)
        : latestBill.content;
      const data = JSON.parse(raw);
      parsedBillTitle = `${data.title || '정산 요청'} (${Number(data.amountPerPerson || data.perPersonAmount || 0).toLocaleString()}원/인)`;
    } catch {
      parsedBillTitle = '정산 요청';
    }
  }

  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
        zIndex: 5,
      }}
    >
      {/* Summary Header */}
      <Box
        onClick={() => setExpanded(!expanded)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          py: 0.75,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden' }}>
          <PushPin sx={{ fontSize: 16, color: 'primary.main', transform: 'rotate(45deg)' }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', whiteSpace: 'nowrap' }}>
            스마트 핀보드 ({totalPinned})
          </Typography>

          {latestPin && (
            <Chip
              icon={<Campaign sx={{ fontSize: '14px !important' }} />}
              label={latestPin.note || `공지 #${latestPin.messageId}`}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.68rem',
                bgcolor: 'rgba(245, 158, 11, 0.14)',
                color: '#D97706',
                fontWeight: 600,
                maxWidth: 180,
              }}
            />
          )}

          {/* Quick Preview Badge */}
          {latestPoll && (
            <Chip
              icon={<HowToVote sx={{ fontSize: '13px !important' }} />}
              label={parsedPollTitle}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.68rem',
                bgcolor: 'rgba(36, 161, 222, 0.1)',
                color: '#24A1DE',
                fontWeight: 600,
                maxWidth: 160,
              }}
            />
          )}

          {latestBill && (
            <Chip
              icon={<AccountBalanceWallet sx={{ fontSize: '13px !important' }} />}
              label={parsedBillTitle}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.68rem',
                bgcolor: 'rgba(46, 204, 113, 0.1)',
                color: '#2ECC71',
                fontWeight: 600,
                maxWidth: 160,
              }}
            />
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton size="small" sx={{ p: 0.25 }}>
            {expanded ? <KeyboardArrowUp fontSize="small" /> : <KeyboardArrowDown fontSize="small" />}
          </IconButton>
        </Box>
      </Box>

      {/* Expanded Accordion Content */}
      <Collapse in={expanded}>
        <Box sx={{ px: 2, py: 1.5, bgcolor: 'action.hover', borderTop: '1px dashed', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
            {serverPins.map((pin) => (
              <Button
                key={`server-pin-${pin.id}`}
                size="small"
                variant="outlined"
                startIcon={<Campaign />}
                onClick={() => onScrollToMessage?.(pin.messageId)}
                sx={{
                  fontSize: '0.75rem',
                  textTransform: 'none',
                  py: 0.2,
                  px: 1,
                  borderColor: '#D97706',
                  color: '#D97706',
                }}
              >
                {(pin.note || `공지 #${pin.messageId}`).slice(0, 32)}
              </Button>
            ))}

            {polls.map((poll) => {
              let title = '투표';
              try {
                const raw = poll.content.startsWith('[POLL:') ? poll.content.slice(6, -1) : poll.content;
                title = JSON.parse(raw).title;
              } catch {}
              return (
                <Button
                  key={`pinned-poll-${poll.id}`}
                  size="small"
                  variant="outlined"
                  startIcon={<HowToVote />}
                  onClick={() => poll.id !== undefined && onScrollToMessage?.(poll.id)}
                  sx={{
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    py: 0.2,
                    px: 1,
                    borderColor: '#24A1DE',
                    color: '#24A1DE',
                  }}
                >
                  {title}
                </Button>
              );
            })}

            {bills.map((bill) => {
              let title = '정산';
              try {
                const raw = bill.content.startsWith('[BILL:') ? bill.content.slice(6, -1) : bill.content;
                const b = JSON.parse(raw);
                title = `${b.title} (${Number(b.totalAmount || 0).toLocaleString()}원)`;
              } catch {}
              return (
                <Button
                  key={`pinned-bill-${bill.id}`}
                  size="small"
                  variant="outlined"
                  startIcon={<AccountBalanceWallet />}
                  onClick={() => bill.id !== undefined && onScrollToMessage?.(bill.id)}
                  sx={{
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    py: 0.2,
                    px: 1,
                    borderColor: '#2ECC71',
                    color: '#2ECC71',
                  }}
                >
                  {title}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            {onOpenInviteModal && (
              <Button
                size="small"
                startIcon={<Share sx={{ fontSize: 14 }} />}
                onClick={onOpenInviteModal}
                sx={{ fontSize: '0.7rem', color: 'text.secondary' }}
              >
                QR 초대
              </Button>
            )}
            {onOpenScheduledModal && (
              <Button
                size="small"
                startIcon={<Schedule sx={{ fontSize: 14 }} />}
                onClick={onOpenScheduledModal}
                sx={{ fontSize: '0.7rem', color: 'text.secondary' }}
              >
                예약 목록
              </Button>
            )}
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
};
