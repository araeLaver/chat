import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Paper,
  Button,
  TextField,
  Switch,
  FormControlLabel,
  Chip,
} from '@mui/material';
import {
  Close,
  NightsStay,
  Bolt,
  CheckCircle,
} from '@mui/icons-material';
import { showSuccess } from '../../stores/notificationStore';

export interface FocusModeState {
  isActive: boolean;
  statusLabel: string;
  autoReplyMessage: string;
  autoReplyEnabled: boolean;
  endTimeMs: number | null;
}

interface FocusPreset {
  id: string;
  label: string;
  durationMinutes: number;
  defaultReply: string;
  badgeColor: string;
}

const FOCUS_PRESETS: FocusPreset[] = [
  {
    id: 'pomodoro',
    label: '🔥 25분 뽀모도로 집중',
    durationMinutes: 25,
    defaultReply: '현재 25분 딥포커스(집중 업무) 중입니다. 급한 용무는 남겨주시면 집중 세션 종료 후 바로 연락드리겠습니다! 🔥',
    badgeColor: '#F43F5E',
  },
  {
    id: 'meeting',
    label: '📅 회의/미팅 중 (1시간)',
    durationMinutes: 60,
    defaultReply: '현재 회의 참석 중이라 메시지 확인이 어렵습니다. 회의 종료 후 즉시 회신드리겠습니다! 📅',
    badgeColor: '#8B5CF6',
  },
  {
    id: 'driving',
    label: '🚗 운전/이동 중 (30분)',
    durationMinutes: 30,
    defaultReply: '현재 운전/이동 중입니다. 목적지 도착 후 안전하게 확인하고 연락드리겠습니다! 🚗',
    badgeColor: '#0EA5E9',
  },
  {
    id: 'offwork',
    label: '🌙 퇴근 후 방해금지 (8시간)',
    durationMinutes: 480,
    defaultReply: '현재 업무 종료 및 휴식 시간입니다. 출근 후 확인하여 빠르게 답변드리겠습니다! 🌙',
    badgeColor: '#10B981',
  },
];

interface FocusModeModalProps {
  open: boolean;
  onClose: () => void;
  focusState: FocusModeState;
  onUpdateFocusState: (nextState: FocusModeState) => void;
}

export const FocusModeModal: React.FC<FocusModeModalProps> = ({
  open,
  onClose,
  focusState,
  onUpdateFocusState,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('pomodoro');
  const [statusLabel, setStatusLabel] = useState(
    focusState.statusLabel || FOCUS_PRESETS[0].label
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState<boolean>(
    focusState.autoReplyEnabled ?? true
  );
  const [autoReplyMessage, setAutoReplyMessage] = useState<string>(
    focusState.autoReplyMessage || FOCUS_PRESETS[0].defaultReply
  );

  const handleSelectPreset = (preset: FocusPreset) => {
    setSelectedPresetId(preset.id);
    setStatusLabel(preset.label);
    setDurationMinutes(preset.durationMinutes);
    setAutoReplyMessage(preset.defaultReply);
  };

  const handleActivate = () => {
    const endTimeMs = Date.now() + durationMinutes * 60 * 1000;
    onUpdateFocusState({
      isActive: true,
      statusLabel: statusLabel.trim() || '🌙 집중 모드',
      autoReplyEnabled,
      autoReplyMessage: autoReplyMessage.trim(),
      endTimeMs,
    });
    showSuccess(`🌙 '${statusLabel}' 모드가 가동되었습니다! (${durationMinutes}분)`);
    onClose();
  };

  const handleDeactivate = () => {
    onUpdateFocusState({
      isActive: false,
      statusLabel: '',
      autoReplyEnabled: false,
      autoReplyMessage: '',
      endTimeMs: null,
    });
    showSuccess('집중 모드가 해제되었습니다.');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: '#1E1B4B',
          color: '#fff',
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <NightsStay sx={{ color: '#A78BFA' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>
              스마트 딥포커스 & 부재중 자동 응답기 (Alt+D)
            </Typography>
            <Typography variant="caption" sx={{ color: '#C4B5FD', fontSize: '0.7rem' }}>
              회의·운전·집중 업무 중 알림을 차단하고 나를 멘션한 상대에게 자동 안내합니다
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2.25, bgcolor: 'background.default' }}>
        <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ mb: 1, display: 'block' }}>
          1. 원터치 상태 프리셋 선택
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, mb: 2 }}>
          {FOCUS_PRESETS.map((preset) => {
            const selected = selectedPresetId === preset.id;
            return (
              <Paper
                key={preset.id}
                elevation={0}
                onClick={() => handleSelectPreset(preset)}
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  cursor: 'pointer',
                  border: '2px solid',
                  borderColor: selected ? preset.badgeColor : 'divider',
                  bgcolor: selected ? `${preset.badgeColor}14` : 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Typography variant="body2" fontWeight={700}>
                  {preset.label}
                </Typography>
                {selected && <CheckCircle sx={{ fontSize: 18, color: preset.badgeColor }} />}
              </Paper>
            );
          })}
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
          <TextField
            label="현재 상태 표시명"
            size="small"
            fullWidth
            value={statusLabel}
            onChange={(e) => setStatusLabel(e.target.value)}
          />
          <TextField
            label="지속 시간(분)"
            type="number"
            size="small"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 25))}
            sx={{ width: 130 }}
          />
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Bolt sx={{ fontSize: 18, color: '#8B5CF6' }} />
              <Typography variant="body2" fontWeight={800}>
                지능형 부재중 자동 응답 (Smart Auto-Responder)
              </Typography>
            </Box>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={autoReplyEnabled}
                  onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                />
              }
              label={
                <Chip
                  label={autoReplyEnabled ? '자동 응답 ON' : 'OFF'}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    bgcolor: autoReplyEnabled ? 'rgba(139, 92, 246, 0.16)' : 'action.hover',
                    color: autoReplyEnabled ? '#8B5CF6' : 'text.secondary',
                  }}
                />
              }
               sx={{ m: 0 }}
            />
          </Box>

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            집중 모드 중 상대방이 나를 `@멘션`하거나 질문을 남기면 아래 안내 문구를 자동으로 대신 답변합니다 (방당 1회 쿨다운 적용).
          </Typography>

          <TextField
            size="small"
            fullWidth
            multiline
            rows={2}
            disabled={!autoReplyEnabled}
            value={autoReplyMessage}
            onChange={(e) => setAutoReplyMessage(e.target.value)}
            placeholder="자동 응답 메시지를 입력하세요"
          />
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 2.25, py: 1.5, bgcolor: 'background.paper', justifyContent: 'space-between' }}>
        {focusState.isActive ? (
          <Button color="error" variant="outlined" onClick={handleDeactivate} sx={{ fontWeight: 700 }}>
            집중 모드 즉시 해제
          </Button>
        ) : (
          <Box />
        )}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={onClose} color="inherit">
            취소
          </Button>
          <Button
            variant="contained"
            onClick={handleActivate}
            sx={{
              fontWeight: 800,
              bgcolor: '#6D28D9',
              '&:hover': { bgcolor: '#5B21B6' },
            }}
          >
            {focusState.isActive ? '집중 설정 업데이트' : '🌙 집중 모드 시작'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};
