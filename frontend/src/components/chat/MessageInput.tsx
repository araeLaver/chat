import { useState, useRef, type KeyboardEvent } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from '@mui/material';
import {
  Send,
  AttachFile,
  Timer,
  Close,
  Image as ImageIcon,
  InsertDriveFile,
  VolumeOff,
  ScheduleSend,
  ArrowDropDown,
  Visibility,
  Poll,
  ReceiptLong,
  FlashOn,
  Mic,
  Brush,
} from '@mui/icons-material';
import { CreateActionModal } from './CreateActionModal';
import { VoiceRecorder } from './VoiceRecorder';
import { QuickSketchModal } from './QuickSketchModal';
import { SlashCommandPalette, type SlashSnippet } from './SlashCommandPalette';
import { webrtcTransferManager } from '../../utils/webrtcFileTransfer';

interface MessageInputProps {
  onSendMessage: (content: string, options?: {
    ttlSeconds?: number;
    replyToId?: number;
    mentions?: string[];
    isSilent?: boolean;
    scheduledAt?: string;
    isViewOnce?: boolean;
  }) => void;
  onSendFile: (file: File) => void;
  onTyping: () => void;
  disabled?: boolean;
  replyTo?: {
    id: number;
    sender: string;
    content: string;
  };
  onCancelReply?: () => void;
}

const TTL_OPTIONS = [
  { label: '없음', value: 0 },
  { label: '30초', value: 30 },
  { label: '1분', value: 60 },
  { label: '5분', value: 300 },
  { label: '1시간', value: 3600 },
  { label: '24시간', value: 86400 },
];

export function MessageInput({
  onSendMessage,
  onSendFile,
  onTyping,
  disabled = false,
  replyTo,
  onCancelReply,
}: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [ttlSeconds, setTtlSeconds] = useState(0);
  const [ttlMenuAnchor, setTtlMenuAnchor] = useState<null | HTMLElement>(null);
  const [attachMenuAnchor, setAttachMenuAnchor] = useState<null | HTMLElement>(null);
  const [sendMenuAnchor, setSendMenuAnchor] = useState<null | HTMLElement>(null);
  const [isSilentMode, setIsSilentMode] = useState(false);
  const [isViewOnceMode, setIsViewOnceMode] = useState(false);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [sketchModalOpen, setSketchModalOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [forceSlashOpen, setForceSlashOpen] = useState(false);

  const showSlashPalette = forceSlashOpen || message.trimStart().startsWith('/');

  const handleSelectSlashSnippet = (snippet: SlashSnippet) => {
    setForceSlashOpen(false);
    if (snippet.actionType === 'OPEN_ACTION_MODAL') {
      setMessage('');
      setActionModalOpen(true);
      return;
    }
    if (snippet.actionType === 'OPEN_SKETCH_MODAL') {
      setMessage('');
      setSketchModalOpen(true);
      return;
    }
    setMessage(snippet.text);
  };

  const handleVoiceSend = (file: File) => {
    setIsRecordingVoice(false);
    if (onSendFile) {
      onSendFile(file);
    } else {
      // Fallback to data URL
      const reader = new FileReader();
      reader.onload = () => {
        onSendMessage(reader.result as string, {
          isSilent: isSilentMode,
          isViewOnce: isViewOnceMode,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const p2pFileInputRef = useRef<HTMLInputElement>(null);

  const handleP2PFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const metadata = webrtcTransferManager.registerFile(file);
    const content = `[P2P_FILE:${JSON.stringify(metadata)}]`;
    onSendMessage(content);
    if (p2pFileInputRef.current) {
      p2pFileInputRef.current.value = '';
    }
  };

  const handleSend = (options?: { silent?: boolean; schedule?: string; viewOnce?: boolean }) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    onSendMessage(trimmed, {
      ttlSeconds: ttlSeconds > 0 ? ttlSeconds : undefined,
      replyToId: replyTo?.id,
      isSilent: options?.silent !== undefined ? options.silent : isSilentMode,
      scheduledAt: options?.schedule !== undefined ? options.schedule : (scheduledTime || undefined),
      isViewOnce: options?.viewOnce !== undefined ? options.viewOnce : isViewOnceMode,
    });

    setMessage('');
    setTtlSeconds(0);
    setIsSilentMode(false);
    setIsViewOnceMode(false);
    setScheduledTime('');
    setSendMenuAnchor(null);
    onCancelReply?.();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    onTyping();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSendFile(file);
    }
    e.target.value = '';
    setAttachMenuAnchor(null);
  };

  const handleTtlSelect = (seconds: number) => {
    setTtlSeconds(seconds);
    setTtlMenuAnchor(null);
  };

  const handleConfirmSchedule = () => {
    if (scheduledTime) {
      handleSend({ schedule: scheduledTime });
      setScheduleDialogOpen(false);
    }
  };

  const ttlLabel = TTL_OPTIONS.find(opt => opt.value === ttlSeconds)?.label || '없음';

  return (
    <Box sx={{ p: 1 }}>
      {/* 답장 표시 */}
      {replyTo && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 1,
            p: 1,
            bgcolor: 'action.hover',
            borderRadius: 1,
            borderLeft: 3,
            borderColor: 'primary.main',
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="primary" fontWeight="bold">
              {replyTo.sender}에게 답장
            </Typography>
            <Typography variant="caption" display="block" noWrap>
              {replyTo.content}
            </Typography>
          </Box>
          <IconButton size="small" onClick={onCancelReply}>
            <Close fontSize="small" />
          </IconButton>
        </Box>
      )}

      {/* 옵션 상태 표시 칩 (TTL / 무소음 / 예약) */}
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: (ttlSeconds > 0 || isSilentMode || scheduledTime) ? 1 : 0 }}>
        {ttlSeconds > 0 && (
          <Chip
            icon={<Timer fontSize="small" />}
            label={`${ttlLabel} 후 삭제`}
            size="small"
            color="warning"
            onDelete={() => setTtlSeconds(0)}
          />
        )}
        {isSilentMode && (
          <Chip
            icon={<VolumeOff fontSize="small" />}
            label="🔇 무소음 전송 모드"
            size="small"
            color="info"
            onDelete={() => setIsSilentMode(false)}
          />
        )}
        {scheduledTime && (
          <Chip
            icon={<ScheduleSend fontSize="small" />}
            label={`⏰ 예약: ${scheduledTime.replace('T', ' ')}`}
            size="small"
            color="secondary"
            onDelete={() => setScheduledTime('')}
          />
        )}
        {isViewOnceMode && (
          <Chip
            icon={<Visibility fontSize="small" />}
            label="👁️ 1회 열람 모드 (5초 뒤 자동 폭파)"
            size="small"
            color="secondary"
            onDelete={() => setIsViewOnceMode(false)}
          />
        )}
      </Box>

      {/* 1초 슬래시(/) 단축어 & 상용구 스니펫 팔레트 */}
      {showSlashPalette && (
        <SlashCommandPalette
          query={message.trimStart().startsWith('/') ? message.trimStart() : '/'}
          onSelectSnippet={handleSelectSlashSnippet}
          onClose={() => {
            setForceSlashOpen(false);
            if (message.trim() === '/') setMessage('');
          }}
        />
      )}

      {/* 입력 영역 */}
      {isRecordingVoice ? (
        <VoiceRecorder
          onSendVoice={handleVoiceSend}
          onCancel={() => setIsRecordingVoice(false)}
        />
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5 }}>
          {/* 첨부 버튼 */}
          <Tooltip title="파일/투표/정산 첨부">
            <IconButton
              onClick={(e) => setAttachMenuAnchor(e.currentTarget)}
              disabled={disabled}
              size="small"
            >
              <AttachFile />
            </IconButton>
          </Tooltip>

          {/* 1회 열람 토글 버튼 */}
          <Tooltip title="1회 열람 안심 모드 (열람 후 5초 뒤 자동 폭파)">
            <IconButton
              onClick={() => setIsViewOnceMode(!isViewOnceMode)}
              disabled={disabled}
              size="small"
              color={isViewOnceMode ? 'secondary' : 'default'}
            >
              <Visibility />
            </IconButton>
          </Tooltip>

          {/* 1초 인룸 화이트보드 스케치 버튼 */}
          <Tooltip title="🎨 1초 인룸 화이트보드 & 약도 스케치">
            <IconButton
              onClick={() => setSketchModalOpen(true)}
              disabled={disabled}
              size="small"
              sx={{ color: '#38BDF8' }}
            >
              <Brush />
            </IconButton>
          </Tooltip>

          {/* 1초 슬래시(/) 단축어 & 상용구 스니펫 버튼 */}
          <Tooltip title="⚡ 1초 슬래시(/) 단축어 & 상용구 스니펫 (/계좌, /회의, /투표 등)">
            <IconButton
              onClick={() => setForceSlashOpen((prev) => !prev)}
              disabled={disabled}
              size="small"
              sx={{ color: showSlashPalette ? '#0284C7' : '#F59E0B' }}
            >
              <FlashOn />
            </IconButton>
          </Tooltip>

          {/* TTL 버튼 */}
          <Tooltip title="자동 삭제 설정">
            <IconButton
              onClick={(e) => setTtlMenuAnchor(e.currentTarget)}
              disabled={disabled}
              size="small"
              color={ttlSeconds > 0 ? 'warning' : 'default'}
            >
              <Timer />
            </IconButton>
          </Tooltip>

          {/* 입력 필드 */}
          <TextField
            fullWidth
            multiline
            maxRows={4}
            placeholder={isSilentMode ? '🔇 무소음으로 메시지 입력...' : '메시지를 입력하세요...'}
            value={message}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              },
            }}
          />

          {/* 전송 버튼 그룹 or 음성 녹음 시작 버튼 */}
          {message.trim() ? (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Tooltip title="전송 (길게 누르거나 ▼로 무소음/예약)">
                <span>
                  <IconButton
                    color="primary"
                    onClick={() => handleSend()}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setSendMenuAnchor(e.currentTarget);
                    }}
                    disabled={disabled}
                  >
                    <Send />
                  </IconButton>
                </span>
              </Tooltip>
              <IconButton
                size="small"
                color="primary"
                onClick={(e) => setSendMenuAnchor(e.currentTarget)}
                disabled={disabled}
                sx={{ p: 0.2, ml: -0.5 }}
              >
                <ArrowDropDown fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            <Tooltip title="음성 메시지 녹음 (원터치)">
              <IconButton
                color="primary"
                onClick={() => setIsRecordingVoice(true)}
                disabled={disabled}
              >
                <Mic />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}

      {/* 첨부 메뉴 */}
      <Menu
        anchorEl={attachMenuAnchor}
        open={Boolean(attachMenuAnchor)}
        onClose={() => setAttachMenuAnchor(null)}
      >
        <MenuItem onClick={() => imageInputRef.current?.click()}>
          <ListItemIcon>
            <ImageIcon />
          </ListItemIcon>
          <ListItemText>이미지</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setAttachMenuAnchor(null); fileInputRef.current?.click(); }}>
          <ListItemIcon>
            <InsertDriveFile />
          </ListItemIcon>
          <ListItemText>파일 전송</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setAttachMenuAnchor(null); setActionModalOpen(true); }}>
          <ListItemIcon>
            <Poll color="primary" />
          </ListItemIcon>
          <ListItemText>📊 실시간 투표 만들기</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setAttachMenuAnchor(null); setActionModalOpen(true); }}>
          <ListItemIcon>
            <ReceiptLong sx={{ color: '#10B981' }} />
          </ListItemIcon>
          <ListItemText>💸 1초 N빵 정산 만들기</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setAttachMenuAnchor(null); setSketchModalOpen(true); }}>
          <ListItemIcon>
            <Brush sx={{ color: '#38BDF8' }} />
          </ListItemIcon>
          <ListItemText
            primary="🎨 1초 화이트보드 스케치"
            secondary="약도, 손글씨, 도식을 즉석에서 그려 전송"
          />
        </MenuItem>
        <MenuItem onClick={() => { setAttachMenuAnchor(null); p2pFileInputRef.current?.click(); }}>
          <ListItemIcon>
            <FlashOn sx={{ color: '#24A1DE' }} />
          </ListItemIcon>
          <ListItemText
            primary="⚡ P2P 대용량 파일 빔"
            secondary="초대용량 무제한 직통 전송 (서버저장 0원)"
          />
        </MenuItem>
      </Menu>

      {/* TTL 메뉴 */}
      <Menu
        anchorEl={ttlMenuAnchor}
        open={Boolean(ttlMenuAnchor)}
        onClose={() => setTtlMenuAnchor(null)}
      >
        {TTL_OPTIONS.map((option) => (
          <MenuItem
            key={option.value}
            onClick={() => handleTtlSelect(option.value)}
            selected={ttlSeconds === option.value}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>

      {/* 전송 옵션 메뉴 (텔레그램 무소음 / 예약 발송) */}
      <Menu
        anchorEl={sendMenuAnchor}
        open={Boolean(sendMenuAnchor)}
        onClose={() => setSendMenuAnchor(null)}
      >
        <MenuItem onClick={() => handleSend()}>
          <ListItemIcon><Send fontSize="small" color="primary" /></ListItemIcon>
          <ListItemText primary="일반 전송" secondary="즉시 전송 및 알림 울림" />
        </MenuItem>
        <MenuItem onClick={() => handleSend({ silent: true })}>
          <ListItemIcon><VolumeOff fontSize="small" color="info" /></ListItemIcon>
          <ListItemText primary="🔇 소리 없이 전송" secondary="상대방에게 무소음/무진동으로 배려 전송" />
        </MenuItem>
        <MenuItem
          onClick={() => {
            setSendMenuAnchor(null);
            setScheduleDialogOpen(true);
          }}
        >
          <ListItemIcon><ScheduleSend fontSize="small" color="secondary" /></ListItemIcon>
          <ListItemText primary="⏰ 메시지 예약 발송" secondary="지정한 날짜/시간에 자동 발송" />
        </MenuItem>
      </Menu>

      {/* 예약 전송 설정 모달 */}
      <Dialog
        open={scheduleDialogOpen}
        onClose={() => setScheduleDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ScheduleSend color="secondary" /> 메시지 예약 발송
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            메시지를 보낼 일시를 선택하세요.
          </Typography>
          <TextField
            type="datetime-local"
            fullWidth
            size="small"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleDialogOpen(false)}>취소</Button>
          <Button
            variant="contained"
            color="secondary"
            onClick={handleConfirmSchedule}
            disabled={!scheduledTime}
          >
            예약 설정
          </Button>
        </DialogActions>
      </Dialog>

      {/* 숨겨진 파일 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        hidden
        onChange={handleFileSelect}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleFileSelect}
      />
      <input
        ref={p2pFileInputRef}
        type="file"
        hidden
        onChange={handleP2PFileSelect}
      />
      {/* 실시간 투표 / 1초 N빵 정산 모달 */}
      <CreateActionModal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        onSendActionMessage={(content) => {
          onSendMessage(content);
        }}
      />

      {/* 1초 인룸 화이트보드 & 약도 스케치 모달 */}
      <QuickSketchModal
        open={sketchModalOpen}
        onClose={() => setSketchModalOpen(false)}
        onSendSketch={(file) => {
          onSendFile(file);
        }}
      />
    </Box>
  );
}

