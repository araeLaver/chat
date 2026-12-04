import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Checkbox,
  LinearProgress,
  TextField,
  IconButton,
} from '@mui/material';
import {
  Checklist,
  Add,
  Celebration,
} from '@mui/icons-material';
import { useAuthStore } from '../../stores/authStore';

export interface ChecklistItem {
  text: string;
  done: boolean;
  checkedBy?: string;
}

export interface ChecklistData {
  title: string;
  items: ChecklistItem[];
}

interface ChecklistCardProps {
  data: ChecklistData;
  isMine: boolean;
}

export const ChecklistCard: React.FC<ChecklistCardProps> = ({ data }) => {
  const currentUser = useAuthStore((s) => s.user);
  const username = currentUser?.username || '나';

  const [items, setItems] = useState<ChecklistItem[]>(() =>
    (data.items || []).map((i) => ({
      text: i.text,
      done: Boolean(i.done),
      checkedBy: i.checkedBy,
    }))
  );
  const [newItemText, setNewItemText] = useState('');

  const completedCount = items.filter((i) => i.done).length;
  const totalCount = items.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAllDone = totalCount > 0 && completedCount === totalCount;

  const toggleItem = (idx: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              done: !item.done,
              checkedBy: !item.done ? username : undefined,
            }
          : item
      )
    );
  };

  const handleAddItem = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    setItems((prev) => [...prev, { text: trimmed, done: false }]);
    setNewItemText('');
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        minWidth: 270,
        maxWidth: 340,
        borderRadius: 2.5,
        bgcolor: '#0F172A',
        color: '#F8FAFC',
        border: '1px solid',
        borderColor: isAllDone ? '#10B981' : 'rgba(16, 185, 129, 0.35)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
        <Chip
          icon={
            isAllDone ? (
              <Celebration sx={{ fontSize: '14px !important', color: '#10B981 !important' }} />
            ) : (
              <Checklist sx={{ fontSize: '14px !important', color: '#10B981 !important' }} />
            )
          }
          label={isAllDone ? '🎉 모두 완료!' : '1초 공동 체크리스트'}
          size="small"
          sx={{
            height: 20,
            fontSize: '0.66rem',
            fontWeight: 800,
            bgcolor: 'rgba(16, 185, 129, 0.16)',
            color: '#34D399',
          }}
        />
        <Typography variant="caption" fontWeight={800} sx={{ color: '#34D399' }}>
          {completedCount}/{totalCount} ({pct}%)
        </Typography>
      </Box>

      <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#fff', mb: 0.75 }}>
        {data.title || '공동 준비물 / 할일 체크리스트'}
      </Typography>

      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 6,
          borderRadius: 3,
          mb: 1.25,
          bgcolor: 'rgba(255, 255, 255, 0.08)',
          '& .MuiLinearProgress-bar': {
            bgcolor: isAllDone ? '#10B981' : '#34D399',
            borderRadius: 3,
          },
        }}
      />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mb: 1.25 }}>
        {items.map((item, idx) => (
          <Box
            key={`${item.text}-${idx}`}
            onClick={() => toggleItem(idx)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 0.75,
              py: 0.35,
              borderRadius: 1.5,
              cursor: 'pointer',
              bgcolor: item.done ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.04)',
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.09)' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0, flex: 1 }}>
              <Checkbox
                size="small"
                checked={item.done}
                sx={{
                  p: 0.25,
                  color: '#64748B',
                  '&.Mui-checked': { color: '#10B981' },
                }}
              />
              <Typography
                variant="body2"
                sx={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  textDecoration: item.done ? 'line-through' : 'none',
                  color: item.done ? '#94A3B8' : '#F8FAFC',
                  wordBreak: 'break-word',
                }}
              >
                {item.text}
              </Typography>
            </Box>
            {item.checkedBy && (
              <Typography variant="caption" sx={{ color: '#34D399', fontSize: '0.65rem', ml: 0.75, whiteSpace: 'nowrap' }}>
                ✓ {item.checkedBy}
              </Typography>
            )}
          </Box>
        ))}
      </Box>

      {/* 인라인 항목 즉시 추가 */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <TextField
          size="small"
          fullWidth
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddItem();
            }
          }}
          placeholder="+ 항목 즉시 추가..."
          sx={{
            '& .MuiOutlinedInput-root': {
              height: 30,
              fontSize: '0.75rem',
              color: '#fff',
              bgcolor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: 1.5,
              '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.14)' },
            },
          }}
        />
        <IconButton
          size="small"
          onClick={handleAddItem}
          disabled={!newItemText.trim()}
          sx={{
            bgcolor: '#10B981',
            color: '#fff',
            width: 30,
            height: 30,
            '&:hover': { bgcolor: '#059669' },
            '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.08)', color: '#64748B' },
          }}
        >
          <Add sx={{ fontSize: 16 }} />
        </IconButton>
      </Box>
    </Paper>
  );
};
