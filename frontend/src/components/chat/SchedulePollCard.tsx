import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Button,
  LinearProgress,
} from '@mui/material';
import {
  EventAvailable,
  EmojiEvents,
  Place,
  CheckCircle,
  RadioButtonUnchecked,
  CalendarMonth,
} from '@mui/icons-material';
import { useAuthStore } from '../../stores/authStore';

export interface ScheduleSlot {
  label: string;
  voters: string[];
}

export interface ScheduleMeetData {
  title: string;
  location?: string;
  slots: ScheduleSlot[];
}

interface SchedulePollCardProps {
  data: ScheduleMeetData;
  isMine: boolean;
}

export const SchedulePollCard: React.FC<SchedulePollCardProps> = ({ data }) => {
  const currentUser = useAuthStore((s) => s.user);
  const username = currentUser?.username || '나';

  const [slots, setSlots] = useState<ScheduleSlot[]>(() =>
    (data.slots || []).map((s) => ({
      label: s.label,
      voters: Array.isArray(s.voters) ? s.voters : [],
    }))
  );

  const toggleSlotVote = (idx: number) => {
    setSlots((prev) =>
      prev.map((slot, i) => {
        if (i !== idx) return slot;
        const alreadyVoted = slot.voters.includes(username);
        const nextVoters = alreadyVoted
          ? slot.voters.filter((v) => v !== username)
          : [...slot.voters, username];
        return { ...slot, voters: nextVoters };
      })
    );
  };

  const maxVotes = useMemo(() => {
    return slots.reduce((max, s) => Math.max(max, s.voters.length), 0);
  }, [slots]);

  const bestSlot = useMemo(() => {
    if (maxVotes === 0) return null;
    return slots.find((s) => s.voters.length === maxVotes) || null;
  }, [slots, maxVotes]);

  const handleOpenGoogleCalendar = () => {
    const title = encodeURIComponent(
      `${data.title}${bestSlot ? ` (${bestSlot.label})` : ''}`
    );
    const location = encodeURIComponent(data.location || '');
    const details = encodeURIComponent(
      `BEAM 1초 약속 매처로 확정된 일정입니다.${bestSlot ? `\n최적 시간: ${bestSlot.label} (${bestSlot.voters.length}명 가능)` : ''}`
    );
    window.open(
      `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&location=${location}&details=${details}`,
      '_blank',
      'noopener,noreferrer'
    );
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
        border: '1px solid rgba(56, 189, 248, 0.35)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
        <Chip
          icon={<EventAvailable sx={{ fontSize: '14px !important', color: '#38BDF8 !important' }} />}
          label="1초 약속 시간 매처"
          size="small"
          sx={{
            height: 20,
            fontSize: '0.66rem',
            fontWeight: 800,
            bgcolor: 'rgba(56, 189, 248, 0.16)',
            color: '#38BDF8',
          }}
        />
        <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.68rem' }}>
          복수 선택 가능
        </Typography>
      </Box>

      <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#fff', mb: 0.4 }}>
        {data.title || '그룹 약속 시간 정하기'}
      </Typography>

      {data.location && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, mb: 1.25, color: '#94A3B8' }}>
          <Place sx={{ fontSize: 13 }} />
          <Typography variant="caption" sx={{ color: '#CBD5E1', fontSize: '0.72rem' }}>
            {data.location}
          </Typography>
        </Box>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.85, my: 1 }}>
        {slots.map((slot, idx) => {
          const isVoted = slot.voters.includes(username);
          const isBest = maxVotes > 0 && slot.voters.length === maxVotes;
          const pct = maxVotes > 0 ? Math.round((slot.voters.length / Math.max(maxVotes, 1)) * 100) : 0;

          return (
            <Box
              key={`${slot.label}-${idx}`}
              onClick={() => toggleSlotVote(idx)}
              sx={{
                p: 1,
                borderRadius: 1.75,
                cursor: 'pointer',
                bgcolor: isVoted ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                border: '1px solid',
                borderColor: isBest
                  ? '#F59E0B'
                  : isVoted
                  ? '#38BDF8'
                  : 'rgba(255, 255, 255, 0.1)',
                transition: 'all 0.15s ease',
                '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.22)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                  {isVoted ? (
                    <CheckCircle sx={{ fontSize: 16, color: '#38BDF8' }} />
                  ) : (
                    <RadioButtonUnchecked sx={{ fontSize: 16, color: '#64748B' }} />
                  )}
                  <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.8rem', color: '#F8FAFC' }}>
                    {slot.label}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {isBest && (
                    <Chip
                      icon={<EmojiEvents sx={{ fontSize: '12px !important', color: '#F59E0B !important' }} />}
                      label="최적"
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        bgcolor: 'rgba(245, 158, 11, 0.2)',
                        color: '#FBBF24',
                      }}
                    />
                  )}
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#38BDF8' }}>
                    {slot.voters.length}명
                  </Typography>
                </Box>
              </Box>

              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{
                  height: 5,
                  borderRadius: 3,
                  bgcolor: 'rgba(255, 255, 255, 0.08)',
                  '& .MuiLinearProgress-bar': {
                    bgcolor: isBest ? '#F59E0B' : '#38BDF8',
                    borderRadius: 3,
                  },
                }}
              />

              {slot.voters.length > 0 && (
                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 0.4, color: '#94A3B8', fontSize: '0.67rem' }}
                  noWrap
                >
                  참여 가능: {slot.voters.join(', ')}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>

      <Button
        fullWidth
        size="small"
        variant="contained"
        startIcon={<CalendarMonth sx={{ fontSize: 15 }} />}
        onClick={handleOpenGoogleCalendar}
        sx={{
          mt: 0.75,
          borderRadius: 1.75,
          fontSize: '0.73rem',
          fontWeight: 800,
          textTransform: 'none',
          bgcolor: '#0284C7',
          '&:hover': { bgcolor: '#0369A1' },
        }}
      >
        {bestSlot ? `🏆 '${bestSlot.label}' 구글 캘린더 등록` : '📅 구글 캘린더에 일정 등록'}
      </Button>
    </Paper>
  );
};
