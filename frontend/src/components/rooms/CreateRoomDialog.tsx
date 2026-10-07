import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControlLabel,
  Switch,
  Box,
  ToggleButtonGroup,
  ToggleButton,
  Typography,
  InputAdornment,
} from '@mui/material';
import {
  Campaign,
  Lock,
  Public,
  Group,
} from '@mui/icons-material';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useAuthStore } from '../../stores/authStore';
import { roomsApi } from '../../api/rooms';
import { showSuccess, showError } from '../../stores/notificationStore';
import type { RoomType } from '../../types';

interface CreateRoomDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateRoomDialog({ open, onClose }: CreateRoomDialogProps) {
  const [roomName, setRoomName] = useState('');
  const [description, setDescription] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('PUBLIC');
  const [handle, setHandle] = useState('');
  const [disableForwarding, setDisableForwarding] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { send } = useWebSocket();
  const { user } = useAuthStore();

  const handleRoomTypeChange = (_: React.MouseEvent<HTMLElement>, newType: RoomType | null) => {
    if (newType) {
      setRoomType(newType);
      if (newType === 'SECRET') {
        setDisableForwarding(true);
      }
    }
  };

  const handleCreate = async () => {
    if (!roomName.trim()) {
      showError('이름을 입력해주세요.');
      return;
    }

    setIsLoading(true);
    try {
      await roomsApi.createRoom({
        roomName: roomName.trim(),
        description: description.trim() || undefined,
        roomType,
        handle: handle.trim() ? handle.trim() : undefined,
        disableForwarding,
        maxMembers: roomType === 'CHANNEL' || roomType === 'PUBLIC' ? 100000 : 100,
      });

      // WebSocket 실시간 목록 갱신 알림
      send({
        type: 'createRoom',
        sender: user?.username || 'anonymous',
        content: roomName.trim(),
        timestamp: new Date().toISOString(),
        userId: user?.id,
      });

      const label =
        roomType === 'CHANNEL'
          ? '방송 채널이 생성되었습니다.'
          : roomType === 'SECRET'
          ? '비밀 채팅방이 생성되었습니다.'
          : '채팅방이 생성되었습니다.';
      showSuccess(label);
      handleClose();
    } catch {
      // Fallback to WebSocket room creation if REST fails
      send({
        type: 'createRoom',
        sender: user?.username || 'anonymous',
        content: roomName.trim(),
        timestamp: new Date().toISOString(),
        userId: user?.id,
      });
      showSuccess('채팅방이 생성되었습니다.');
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setRoomName('');
    setDescription('');
    setRoomType('PUBLIC');
    setHandle('');
    setDisableForwarding(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        새 채널 / 그룹 / 비밀채팅 만들기
      </DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
              유형 선택 (텔레그램 모드)
            </Typography>
            <ToggleButtonGroup
              color="primary"
              value={roomType}
              exclusive
              onChange={handleRoomTypeChange}
              fullWidth
              size="small"
            >
              <ToggleButton value="PUBLIC">
                <Public fontSize="small" sx={{ mr: 0.5 }} />
                슈퍼그룹
              </ToggleButton>
              <ToggleButton value="CHANNEL">
                <Campaign fontSize="small" sx={{ mr: 0.5 }} />
                방송 채널
              </ToggleButton>
              <ToggleButton value="SECRET">
                <Lock fontSize="small" sx={{ mr: 0.5 }} />
                비밀 채팅
              </ToggleButton>
              <ToggleButton value="PRIVATE">
                <Group fontSize="small" sx={{ mr: 0.5 }} />
                비공개 그룹
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <TextField
            label={roomType === 'CHANNEL' ? '채널 이름' : '채팅방 이름'}
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            fullWidth
            required
            autoFocus
            placeholder={
              roomType === 'CHANNEL'
                ? '예: BEAM 공식 뉴스 채널'
                : roomType === 'SECRET'
                ? '예: 1급 기밀 보안 대화'
                : '예: BEAM 개발자 커뮤니티'
            }
          />

          {(roomType === 'CHANNEL' || roomType === 'PUBLIC') && (
            <TextField
              label="공개 핸들 (@handle, 선택)"
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              fullWidth
              placeholder="beam_official"
              helperText="누구나 @핸들로 검색하여 구독하거나 참여할 수 있습니다 (최대 100,000명)"
              InputProps={{
                startAdornment: <InputAdornment position="start">@</InputAdornment>,
              }}
            />
          )}

          <TextField
            label="설명 / 공지 (선택)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            multiline
            rows={2}
            placeholder="채널이나 채팅방의 소개글을 입력하세요"
          />

          <FormControlLabel
            control={
              <Switch
                checked={disableForwarding}
                onChange={(e) => setDisableForwarding(e.target.checked)}
              />
            }
            label="메시지 전달 및 복사/저장 제한 (콘텐츠 보호)"
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={isLoading}>
          취소
        </Button>
        <Button
          onClick={handleCreate}
          variant="contained"
          disabled={isLoading || !roomName.trim()}
        >
          {isLoading ? '생성 중...' : '만들기'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
