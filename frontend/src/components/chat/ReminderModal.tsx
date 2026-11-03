import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  IconButton,
  Paper,
  Button,
  Chip,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  Close,
  Alarm,
  AlarmAdd,
  AlarmOn,
  DeleteOutline,
  Launch,
  CheckCircleOutline,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { showSuccess } from '../../stores/notificationStore';

export interface SnoozeReminderItem {
  id: string;
  content: string;
  sender?: string;
  roomId?: string | number;
  messageId?: number;
  remindAtMs: number;
  fired?: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'beam_snooze_reminders_v1';

export function loadReminders(): SnoozeReminderItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReminders(items: SnoozeReminderItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function addSnoozeReminder(params: {
  content: string;
  sender?: string;
  roomId?: string | number;
  messageId?: number;
  delayMinutes: number;
}): SnoozeReminderItem {
  const current = loadReminders();
  const next: SnoozeReminderItem = {
    id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    content: params.content,
    sender: params.sender,
    roomId: params.roomId,
    messageId: params.messageId,
    remindAtMs: Date.now() + params.delayMinutes * 60 * 1000,
    fired: false,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...current];
  saveReminders(updated);
  window.dispatchEvent(new CustomEvent('beam:reminders-updated'));
  return next;
}

interface ReminderModalProps {
  open: boolean;
  onClose: () => void;
  currentRoomId?: string | number;
  onJumpToMessage?: (messageId: number) => void;
}

export const ReminderModal: React.FC<ReminderModalProps> = ({
  open,
  onClose,
  currentRoomId,
  onJumpToMessage,
}) => {
  const [items, setItems] = useState<SnoozeReminderItem[]>(() => loadReminders());
  const [customNote, setCustomNote] = useState('');
  const [delayMinutes, setDelayMinutes] = useState<number>(30);

  useEffect(() => {
    if (open) {
      setItems(loadReminders());
    }
  }, [open]);

  useEffect(() => {
    const handleUpdated = () => setItems(loadReminders());
    window.addEventListener('beam:reminders-updated', handleUpdated);
    return () => window.removeEventListener('beam:reminders-updated', handleUpdated);
  }, []);

  const handleAddCustom = () => {
    const trimmed = customNote.trim();
    if (!trimmed) return;
    addSnoozeReminder({
      content: trimmed,
      roomId: currentRoomId,
      delayMinutes,
    });
    setCustomNote('');
    showSuccess(`⏰ ${delayMinutes}분 뒤 리마인더 알림이 예약되었습니다!`);
  };

  const handleDelete = (id: string) => {
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    saveReminders(updated);
    window.dispatchEvent(new CustomEvent('beam:reminders-updated'));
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
          <Alarm sx={{ color: '#38BDF8' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>
              스마트 메시지 스누즈 & 리마인더 센터 (Alt+R)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              읽고 나중에 답장해야 할 메시지를 원하는 시간에 다시 알려드립니다
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: 'background.default', minHeight: 320 }}>
        {/* 빠른 리마인더 직접 등록 */}
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            mb: 2,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            ⏰ 새 리마인더 / 스누즈 알림 예약
          </Typography>
          <TextField
            size="small"
            fullWidth
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="잊지 말아야 할 답장이나 할 일을 입력하세요..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            sx={{ mb: 1 }}
          />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {[
                { label: '10분 뒤', mins: 10 },
                { label: '30분 뒤', mins: 30 },
                { label: '1시간 뒤', mins: 60 },
                { label: '3시간 뒤', mins: 180 },
              ].map((opt) => (
                <Chip
                  key={opt.mins}
                  label={opt.label}
                  size="small"
                  onClick={() => setDelayMinutes(opt.mins)}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                    bgcolor: delayMinutes === opt.mins ? '#0284C7' : 'action.hover',
                    color: delayMinutes === opt.mins ? '#fff' : 'text.secondary',
                  }}
                />
              ))}
            </Box>
            <Button
              size="small"
              variant="contained"
              startIcon={<AlarmAdd />}
              disabled={!customNote.trim()}
              onClick={handleAddCustom}
              sx={{
                fontWeight: 800,
                textTransform: 'none',
                bgcolor: '#0284C7',
                '&:hover': { bgcolor: '#0369A1' },
              }}
            >
              알림 등록
            </Button>
          </Box>
        </Paper>

        {/* 예약된 리마인더 목록 */}
        {items.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
            <AlarmOn sx={{ fontSize: 46, color: 'action.disabled', mb: 1 }} />
            <Typography variant="body2" fontWeight={700}>
              예약된 스누즈 리마인더가 없습니다.
            </Typography>
            <Typography variant="caption" color="text.disabled">
              대화 말풍선 옆 ⏰ 아이콘을 누르면 30분 뒤 잊지 않도록 다시 알려드립니다!
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {items.map((item) => {
              const isDue = item.remindAtMs <= Date.now() || item.fired;
              return (
                <Paper
                  key={item.id}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderLeft: `4px solid ${isDue ? '#F59E0B' : '#0284C7'}`,
                    bgcolor: 'background.paper',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <Chip
                        label={
                          isDue
                            ? '🔔 알림 도달'
                            : `⏰ ${format(new Date(item.remindAtMs), 'HH:mm')} 예정`
                        }
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          bgcolor: isDue ? 'rgba(245, 158, 11, 0.16)' : 'rgba(2, 132, 199, 0.14)',
                          color: isDue ? '#D97706' : '#0284C7',
                        }}
                      />
                      {item.sender && (
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          from {item.sender}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.25 }}>
                      {item.messageId && onJumpToMessage && (
                        <Tooltip title="원본 메시지로 이동">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => {
                              onClose();
                              setTimeout(() => onJumpToMessage(item.messageId!), 150);
                            }}
                          >
                            <Launch sx={{ fontSize: 15 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="완료 및 삭제">
                        <IconButton size="small" color="success" onClick={() => handleDelete(item.id)}>
                          <CheckCircleOutline sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="삭제">
                        <IconButton size="small" color="error" onClick={() => handleDelete(item.id)}>
                          <DeleteOutline sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                  <Typography variant="body2" sx={{ fontSize: '0.84rem', whiteSpace: 'pre-wrap' }}>
                    {item.content}
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
