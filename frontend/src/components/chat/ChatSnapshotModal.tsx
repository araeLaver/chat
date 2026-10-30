import React, { useState, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Button,
  Switch,
  FormControlLabel,
  Paper,
  Chip,
} from '@mui/material';
import {
  Close,
  CameraAlt,
  ContentCopy,
  Download,
  Security,
} from '@mui/icons-material';
import { showSuccess } from '../../stores/notificationStore';
import type { ChatMessage } from '../../types';

interface ChatSnapshotModalProps {
  open: boolean;
  onClose: () => void;
  roomName: string;
  messages: ChatMessage[];
}

const ANON_ALIASES = [
  '익명 호랑이 #1',
  '익명 판다 #2',
  '익명 독수리 #3',
  '익명 돌고래 #4',
  '익명 여우 #5',
  '익명 토끼 #6',
];

function maskSensitiveText(text: string): string {
  // Mask phone numbers & bank accounts
  return text
    .replace(/\b01[016789]-?\d{3,4}-?\d{4}\b/g, '010-****-****')
    .replace(/\b\d{3,6}-\d{2,6}-\d{4,6}\b/g, '***-****-****');
}

export const ChatSnapshotModal: React.FC<ChatSnapshotModalProps> = ({
  open,
  onClose,
  roomName,
  messages,
}) => {
  const [anonymizeSenders, setAnonymizeSenders] = useState(true);
  const [maskPrivateInfo, setMaskPrivateInfo] = useState(true);

  const recentMessages = useMemo(() => {
    return messages.filter((m) => m.type !== 'system').slice(-10);
  }, [messages]);

  const senderMap = useMemo(() => {
    const map: Record<string, string> = {};
    let idx = 0;
    for (const m of recentMessages) {
      if (m.sender && !map[m.sender]) {
        map[m.sender] = ANON_ALIASES[idx % ANON_ALIASES.length];
        idx++;
      }
    }
    return map;
  }, [recentMessages]);

  const getFormattedSender = (sender: string) => {
    return anonymizeSenders ? senderMap[sender] || '익명 참여자' : sender;
  };

  const getFormattedContent = (content: string) => {
    if (content.startsWith('[POLL:')) return '📊 [실시간 투표 카드]';
    if (content.startsWith('[BILL:')) return '💸 [1초 N빵 정산 카드]';
    if (content.startsWith('[P2P_FILE:')) return '⚡ [P2P 대용량 파일]';
    return maskPrivateInfo ? maskSensitiveText(content) : content;
  };

  const handleCopyTextSnapshot = () => {
    const header = `📸 [BEAM 안심 대화 스냅샷 - ${anonymizeSenders ? '익명 보호 모드' : roomName}]\n`;
    const body = recentMessages
      .map((m) => `[${getFormattedSender(m.sender)}] ${getFormattedContent(m.content)}`)
      .join('\n');
    navigator.clipboard.writeText(`${header}----------------------------------\n${body}`);
    showSuccess('📸 개인정보가 보호된 대화 스냅샷이 클립보드에 복사되었습니다!');
  };

  const handleDownloadImageSnapshot = () => {
    const canvas = document.createElement('canvas');
    const width = 640;
    const rowHeight = 56;
    const height = Math.max(260, 110 + recentMessages.length * rowHeight);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    // Header
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, width, 64);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(
      `📸 BEAM 안심 캡처 (${anonymizeSenders ? '익명 보호 ON' : roomName})`,
      24,
      38
    );

    // Messages
    let y = 96;
    for (const m of recentMessages) {
      const sender = getFormattedSender(m.sender);
      const content = getFormattedContent(m.content).slice(0, 48);

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(sender, 24, y);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '14px sans-serif';
      ctx.fillText(content, 24, y + 22);
      y += rowHeight;
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `beam_safe_capture_${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showSuccess('📸 안심 캡처 이미지가 저장되었습니다!');
    }, 'image/png');
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          bgcolor: '#0F172A',
          color: '#fff',
          py: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CameraAlt sx={{ color: '#38BDF8' }} />
          <Typography variant="subtitle1" fontWeight={700}>
            📸 1초 안심 대화 캡처 & 자동 모자이크
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: '#1E293B', color: '#fff' }}>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            mb: 2,
            p: 1.5,
            borderRadius: 2,
            bgcolor: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
          }}
        >
          <FormControlLabel
            control={
              <Switch
                checked={anonymizeSenders}
                onChange={(e) => setAnonymizeSenders(e.target.checked)}
                color="info"
                size="small"
              />
            }
            label={
              <Typography variant="caption" fontWeight={700} sx={{ color: '#E2E8F0' }}>
                🕵️ 발신자 이름 자동 익명화 (익명 동물 닉네임)
              </Typography>
            }
          />
          <FormControlLabel
            control={
              <Switch
                checked={maskPrivateInfo}
                onChange={(e) => setMaskPrivateInfo(e.target.checked)}
                color="success"
                size="small"
              />
            }
            label={
              <Typography variant="caption" fontWeight={700} sx={{ color: '#E2E8F0' }}>
                🔒 계좌번호 / 전화번호 자동 마스킹 (***-****)
              </Typography>
            }
          />
        </Box>

        {/* 프리뷰 카드 */}
        <Paper
          elevation={3}
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: '#0F172A',
            color: '#F8FAFC',
            maxHeight: 300,
            overflowY: 'auto',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="caption" sx={{ color: '#38BDF8', fontWeight: 700 }}>
              ✨ 캡처 미리보기 (최근 {recentMessages.length}개 대화)
            </Typography>
            <Chip
              icon={<Security sx={{ fontSize: '13px !important', color: '#34D399 !important' }} />}
              label="개인정보 보호 적용됨"
              size="small"
              sx={{
                height: 20,
                fontSize: '0.66rem',
                bgcolor: 'rgba(52, 211, 153, 0.15)',
                color: '#34D399',
                fontWeight: 700,
              }}
            />
          </Box>

          {recentMessages.length === 0 ? (
            <Typography variant="body2" color="gray" align="center" sx={{ py: 4 }}>
              캡처할 대화 내역이 없습니다.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {recentMessages.map((m, idx) => (
                <Box
                  key={m.id || idx}
                  sx={{
                    p: 1,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(255,255,255,0.04)',
                    borderLeft: '3px solid #38BDF8',
                  }}
                >
                  <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 700, display: 'block' }}>
                    {getFormattedSender(m.sender)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#F1F5F9', fontSize: '0.84rem' }}>
                    {getFormattedContent(m.content)}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Paper>
      </DialogContent>

      <DialogActions sx={{ bgcolor: '#0F172A', px: 2, py: 1.5 }}>
        <Button onClick={onClose} sx={{ color: '#94A3B8' }}>
          닫기
        </Button>
        <Button
          variant="outlined"
          startIcon={<ContentCopy />}
          onClick={handleCopyTextSnapshot}
          sx={{ color: '#38BDF8', borderColor: '#38BDF8', fontWeight: 700 }}
        >
          텍스트 복사
        </Button>
        <Button
          variant="contained"
          startIcon={<Download />}
          onClick={handleDownloadImageSnapshot}
          sx={{ bgcolor: '#38BDF8', color: '#0F172A', fontWeight: 800, '&:hover': { bgcolor: '#0284C7', color: '#fff' } }}
        >
          안심 캡처 이미지 저장
        </Button>
      </DialogActions>
    </Dialog>
  );
};
