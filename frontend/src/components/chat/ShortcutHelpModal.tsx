import React from 'react';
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
} from '@mui/material';
import { Close, Keyboard, Launch } from '@mui/icons-material';

interface ShortcutEntry {
  keys: string;
  title: string;
  desc: string;
  color: string;
  onTrigger?: () => void;
}

interface ShortcutHelpModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSearch?: () => void;
  onTogglePrivacy?: () => void;
  onOpenCloudDrawer?: () => void;
  onOpenFocusMode?: () => void;
  onOpenRoomVault?: () => void;
  onOpenReminders?: () => void;
  onOpenSnapshot?: () => void;
}

export const ShortcutHelpModal: React.FC<ShortcutHelpModalProps> = ({
  open,
  onClose,
  onOpenSearch,
  onTogglePrivacy,
  onOpenCloudDrawer,
  onOpenFocusMode,
  onOpenRoomVault,
  onOpenReminders,
  onOpenSnapshot,
}) => {
  const shortcuts: ShortcutEntry[] = [
    {
      keys: 'Cmd/Ctrl + K',
      title: '⚡ 옴니 통합 검색 (Omni-Search)',
      desc: '모든 채팅방·메시지·발신자를 0.1초 만에 통합 검색하고 점프합니다.',
      color: '#38BDF8',
      onTrigger: onOpenSearch,
    },
    {
      keys: 'Alt + M',
      title: '☁️ 1초 나만의 클라우드 서랍 (나와의 채팅)',
      desc: '현재 방을 나가지 않고 슬라이드오버 서랍에서 메모·할일·계좌를 관리 및 전송합니다.',
      color: '#0EA5E9',
      onTrigger: onOpenCloudDrawer,
    },
    {
      keys: 'Alt + G',
      title: '🗂️ 무료 무제한 방 서랍 갤러리 & 백업',
      desc: '방 안의 모든 링크, 파일, 사진, 코드 스니펫을 모아보고 마크다운 회의록으로 백업합니다.',
      color: '#F97316',
      onTrigger: onOpenRoomVault,
    },
    {
      keys: 'Alt + R',
      title: '⏰ 스마트 메시지 스누즈 & 리마인더 센터',
      desc: '읽고 나중에 답장해야 할 메시지를 원하는 시간에 다시 알려줍니다.',
      color: '#0284C7',
      onTrigger: onOpenReminders,
    },
    {
      keys: 'Alt + B',
      title: '🕶️ 시선 차단 프라이버시 실드 (Blur Mode)',
      desc: '공공장소에서 전체 대화를 블러 처리하고 마우스를 올린 말풍선만 선명하게 보여줍니다.',
      color: '#10B981',
      onTrigger: onTogglePrivacy,
    },
    {
      keys: 'Alt + D',
      title: '🌙 스마트 딥포커스 & 부재중 자동 응답기',
      desc: '뽀모도로 집중·회의·운전 중 나를 멘션한 상대에게 무소음 자동 안내를 대신 보냅니다.',
      color: '#8B5CF6',
      onTrigger: onOpenFocusMode,
    },
    {
      keys: '/단축어',
      title: '⚡ 1초 슬래시(/) 상용구 & 액션 팔레트',
      desc: '입력창에 /계좌, /회의, /투표, /정산, /스케치 를 입력해 1초 만에 실행합니다.',
      color: '#F59E0B',
    },
    {
      keys: '📸 안심 캡처',
      title: '📸 1초 안심 대화 캡처 & 개인정보 자동 모자이크',
      desc: '발신자 동물 가명 치환 및 전화번호/계좌번호 자동 마스킹 후 PNG로 저장합니다.',
      color: '#EC4899',
      onTrigger: onOpenSnapshot,
    },
  ];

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
          <Keyboard sx={{ color: '#38BDF8' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>
              BEAM 파워유저 단축키 & 킬러 기능 커맨드 허브 (Alt+/)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              카카오톡·텔레그램을 압도하는 1초 편의 기능을 단축키 또는 원클릭으로 즉시 실행하세요
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: 'background.default' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
          {shortcuts.map((s) => (
            <Paper
              key={s.keys}
              elevation={0}
              sx={{
                p: 1.35,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                borderLeft: `4px solid ${s.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Box sx={{ flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
                  <Chip
                    label={s.keys}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      bgcolor: `${s.color}20`,
                      color: s.color,
                    }}
                  />
                  <Typography variant="body2" fontWeight={800}>
                    {s.title}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  {s.desc}
                </Typography>
              </Box>
              {s.onTrigger && (
                <Button
                  size="small"
                  variant="outlined"
                  endIcon={<Launch sx={{ fontSize: 13 }} />}
                  onClick={() => {
                    onClose();
                    setTimeout(() => s.onTrigger?.(), 100);
                  }}
                  sx={{ whiteSpace: 'nowrap', fontSize: '0.7rem', fontWeight: 700, textTransform: 'none' }}
                >
                  실행
                </Button>
              )}
            </Paper>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
};
