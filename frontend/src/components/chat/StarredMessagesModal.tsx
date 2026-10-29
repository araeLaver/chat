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
  TextField,
  Chip,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import {
  Close,
  Star,
  DeleteOutline,
  ContentCopy,
  EditNote,
  Check,
  Launch,
} from '@mui/icons-material';
import { apiClient } from '../../api/axios';
import { useRoomStore } from '../../stores/roomStore';
import { showSuccess } from '../../stores/notificationStore';

interface StarredItem {
  id: number;
  messageId: number;
  messageType: string;
  roomId?: string;
  conversationId?: string;
  note?: string;
  createdAt: string;
}

interface StarredMessagesModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToMessage?: (messageId: number) => void;
}

export const StarredMessagesModal: React.FC<StarredMessagesModalProps> = ({
  open,
  onClose,
  onJumpToMessage,
}) => {
  const [items, setItems] = useState<StarredItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editNote, setEditNote] = useState('');
  const { setCurrentRoom, currentRoomId } = useRoomStore();

  const fetchStarred = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/v1/stars/my?page=0&size=50');
      setItems(res.data?.starredMessages || []);
    } catch (err) {
      console.error('Failed to load starred messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchStarred();
    }
  }, [open]);

  const handleUnstar = async (item: StarredItem) => {
    try {
      await apiClient.delete(`/api/v1/stars/${item.messageType}/${item.messageId}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      showSuccess('보관함에서 제거되었습니다.');
    } catch (err) {
      console.error('Failed to unstar:', err);
    }
  };

  const handleSaveNote = async (starId: number) => {
    try {
      await apiClient.put(`/api/v1/stars/${starId}/note`, { note: editNote });
      setItems((prev) =>
        prev.map((item) => (item.id === starId ? { ...item, note: editNote } : item))
      );
      setEditingId(null);
      showSuccess('메모가 저장되었습니다.');
    } catch (err) {
      console.error('Failed to update note:', err);
    }
  };

  const handleCopy = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showSuccess('클립보드에 복사되었습니다.');
  };

  const handleJump = (item: StarredItem) => {
    if (item.roomId && item.roomId !== String(currentRoomId)) {
      setCurrentRoom(item.roomId);
    }
    onClose();
    setTimeout(() => {
      onJumpToMessage?.(item.messageId);
    }, 150);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          bgcolor: '#1E1E2E',
          color: '#fff',
          py: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Star sx={{ color: '#F59E0B' }} />
          <Typography variant="subtitle1" fontWeight={700}>
            나만의 별표 메시지 & 메모 금고 ({items.length})
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: 'background.default', minHeight: 320 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={32} />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
            <Star sx={{ fontSize: 48, color: 'action.disabled', mb: 1 }} />
            <Typography variant="body1" fontWeight={600}>
              보관된 별표 메시지가 없습니다.
            </Typography>
            <Typography variant="caption">
              중요한 계좌번호, 일정, 공지 메시지 옆의 ⭐ 버튼을 눌러 나만의 금고에 보관하세요!
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 0.5 }}>
            {items.map((item) => (
              <Paper
                key={item.id}
                elevation={1}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  borderLeft: '4px solid #F59E0B',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={item.roomId ? `방 #${item.roomId}` : item.messageType}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        bgcolor: 'rgba(245, 158, 11, 0.15)',
                        color: '#D97706',
                      }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      메시지 #{item.messageId}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Tooltip title="내용 복사">
                      <IconButton size="small" onClick={() => handleCopy(item.note)}>
                        <ContentCopy sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="메모 편집">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditNote(item.note || '');
                        }}
                      >
                        <EditNote sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="메시지 위치로 이동">
                      <IconButton size="small" color="primary" onClick={() => handleJump(item)}>
                        <Launch sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="보관 해제">
                      <IconButton size="small" color="error" onClick={() => handleUnstar(item)}>
                        <DeleteOutline sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                {editingId === item.id ? (
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="보관 메모 또는 메시지 내용을 입력하세요"
                    />
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<Check />}
                      onClick={() => handleSaveNote(item.id)}
                      sx={{ whiteSpace: 'nowrap' }}
                    >
                      저장
                    </Button>
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      bgcolor: 'action.hover',
                      p: 1,
                      borderRadius: 1,
                      fontSize: '0.85rem',
                    }}
                  >
                    {item.note || `(메시지 #${item.messageId})`}
                  </Typography>
                )}
              </Paper>
            ))}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
