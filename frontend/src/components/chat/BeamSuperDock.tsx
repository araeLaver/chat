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
  Divider,
} from '@mui/material';
import {
  Close,
  AutoAwesome,
  Devices,
  CameraAlt,
  FolderSpecial,
  CloudDone,
  AlternateEmail,
  NightsStay,
  Alarm,
  QrCode2,
  Star,
  Search,
  Download,
  Palette,
} from '@mui/icons-material';

export type RoomVibeId = 'DEFAULT' | 'AURORA' | 'MIDNIGHT' | 'CAFE';

export const ROOM_VIBES: Record<
  RoomVibeId,
  { label: string; emoji: string; background: string; preview: string }
> = {
  DEFAULT: {
    label: '기본',
    emoji: '✨',
    background: 'transparent',
    preview: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
  },
  AURORA: {
    label: '오로라 네온',
    emoji: '🌌',
    background:
      'radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.16), transparent 45%), radial-gradient(circle at 85% 80%, rgba(168, 85, 247, 0.18), transparent 45%), linear-gradient(180deg, #090E1A 0%, #111827 100%)',
    preview: 'linear-gradient(135deg, #0EA5E9 0%, #7C3AED 100%)',
  },
  MIDNIGHT: {
    label: '미드나잇 OLED',
    emoji: '🌙',
    background: 'linear-gradient(180deg, #020617 0%, #0B1120 100%)',
    preview: 'linear-gradient(135deg, #020617 0%, #1E1B4B 100%)',
  },
  CAFE: {
    label: '웜 카페',
    emoji: '☕',
    background:
      'radial-gradient(circle at 20% 10%, rgba(245, 158, 11, 0.12), transparent 50%), linear-gradient(180deg, #1C1917 0%, #292524 100%)',
    preview: 'linear-gradient(135deg, #92400E 0%, #44403C 100%)',
  },
};

const VIBE_STORAGE_KEY = 'beam_room_vibes_v1';

export function loadRoomVibe(roomId?: string): RoomVibeId {
  if (!roomId) return 'DEFAULT';
  try {
    const raw = localStorage.getItem(VIBE_STORAGE_KEY);
    if (!raw) return 'DEFAULT';
    const map = JSON.parse(raw);
    return (map[roomId] as RoomVibeId) || 'DEFAULT';
  } catch {
    return 'DEFAULT';
  }
}

export function saveRoomVibe(roomId: string, vibe: RoomVibeId) {
  try {
    const raw = localStorage.getItem(VIBE_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[roomId] = vibe;
    localStorage.setItem(VIBE_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

interface BeamSuperDockProps {
  open: boolean;
  onClose: () => void;
  currentVibe: RoomVibeId;
  onSelectVibe: (vibe: RoomVibeId) => void;
  onHandoffClick?: () => void;
  onAiDigestClick?: () => void;
  onImportChatClick?: () => void;
  onSnapshotClick?: () => void;
  onRoomVaultClick?: () => void;
  onCloudDrawerClick?: () => void;
  onMentionCenterClick?: () => void;
  onFocusModeClick?: () => void;
  onRemindersClick?: () => void;
  onInviteClick?: () => void;
  onStarredVaultClick?: () => void;
  onSearchClick?: () => void;
}

export const BeamSuperDock: React.FC<BeamSuperDockProps> = ({
  open,
  onClose,
  currentVibe,
  onSelectVibe,
  onHandoffClick,
  onAiDigestClick,
  onImportChatClick,
  onSnapshotClick,
  onRoomVaultClick,
  onCloudDrawerClick,
  onMentionCenterClick,
  onFocusModeClick,
  onRemindersClick,
  onInviteClick,
  onStarredVaultClick,
  onSearchClick,
}) => {
  const trigger = (fn?: () => void) => {
    onClose();
    if (fn) {
      setTimeout(() => fn(), 80);
    }
  };

  const tools = [
    {
      label: '앱↔웹 이어가기',
      sub: '0.1초 QR 핸드오프',
      color: '#38BDF8',
      icon: <Devices fontSize="small" />,
      onClick: onHandoffClick,
    },
    {
      label: 'AI 3줄 요약',
      sub: '핵심·할일 자동 추출',
      color: '#C084FC',
      icon: <AutoAwesome fontSize="small" />,
      onClick: onAiDigestClick,
    },
    {
      label: '무제한 방 서랍',
      sub: 'Alt+G · 회의록 백업',
      color: '#F97316',
      icon: <FolderSpecial fontSize="small" />,
      onClick: onRoomVaultClick,
    },
    {
      label: '나만의 서랍',
      sub: 'Alt+M · 나와의 채팅',
      color: '#0EA5E9',
      icon: <CloudDone fontSize="small" />,
      onClick: onCloudDrawerClick,
    },
    {
      label: '@멘션·액션',
      sub: '호출·투표·정산 집계',
      color: '#F43F5E',
      icon: <AlternateEmail fontSize="small" />,
      onClick: onMentionCenterClick,
    },
    {
      label: '안심 대화 캡처',
      sub: '실명·계좌 자동모자이크',
      color: '#EC4899',
      icon: <CameraAlt fontSize="small" />,
      onClick: onSnapshotClick,
    },
    {
      label: '딥포커스 응답',
      sub: 'Alt+D · 부재중 자동답장',
      color: '#8B5CF6',
      icon: <NightsStay fontSize="small" />,
      onClick: onFocusModeClick,
    },
    {
      label: '스누즈 리마인더',
      sub: 'Alt+R · 나중에 다시알림',
      color: '#0284C7',
      icon: <Alarm fontSize="small" />,
      onClick: onRemindersClick,
    },
    {
      label: '카톡 불러오기',
      sub: '1초 대화 마이그레이션',
      color: '#FEE500',
      icon: <Download fontSize="small" />,
      onClick: onImportChatClick,
    },
    {
      label: '1초 초대 QR',
      sub: '무설치 링크·QR 초대',
      color: '#10B981',
      icon: <QrCode2 fontSize="small" />,
      onClick: onInviteClick,
    },
    {
      label: '별표 메모 금고',
      sub: '중요 메시지 영구보관',
      color: '#F59E0B',
      icon: <Star fontSize="small" />,
      onClick: onStarredVaultClick,
    },
    {
      label: '옴니 통합 검색',
      sub: 'Cmd+K · 전체 방 검색',
      color: '#94A3B8',
      icon: <Search fontSize="small" />,
      onClick: onSearchClick,
    },
  ].filter((t) => Boolean(t.onClick));

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: '#0B1120',
          color: '#fff',
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AutoAwesome sx={{ color: '#38BDF8' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              BEAM 슈퍼 도구함 (App & Web Super Dock)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              다른 메신저에는 없는 차세대 편의 기능과 대화방 공간 무드 테마를 1초 만에 실행하세요
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: '#0F172A', color: '#F8FAFC' }}>
        {/* 공간 무드 테마 피커 */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
            <Palette sx={{ fontSize: 16, color: '#38BDF8' }} />
            <Typography variant="caption" fontWeight={800} sx={{ color: '#CBD5E1' }}>
              🌌 대화방 공간 무드 테마 (Spatial Vibe)
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {(Object.keys(ROOM_VIBES) as RoomVibeId[]).map((vibeId) => {
              const vibe = ROOM_VIBES[vibeId];
              const active = currentVibe === vibeId;
              return (
                <Paper
                  key={vibeId}
                  elevation={0}
                  onClick={() => onSelectVibe(vibeId)}
                  sx={{
                    p: 1,
                    borderRadius: 2,
                    cursor: 'pointer',
                    textAlign: 'center',
                    background: vibe.preview,
                    border: '2px solid',
                    borderColor: active ? '#38BDF8' : 'rgba(255,255,255,0.12)',
                    boxShadow: active ? '0 0 14px rgba(56, 189, 248, 0.4)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Typography sx={{ fontSize: '1.1rem', lineHeight: 1.2 }}>{vibe.emoji}</Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: '#fff', fontWeight: 800, fontSize: '0.68rem', display: 'block', mt: 0.3 }}
                  >
                    {vibe.label}
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mb: 2 }} />

        {/* 슈퍼 액션 그리드 */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
            gap: 1.1,
          }}
        >
          {tools.map((tool) => (
            <Paper
              key={tool.label}
              elevation={0}
              onClick={() => trigger(tool.onClick)}
              sx={{
                p: 1.25,
                borderRadius: 2.25,
                cursor: 'pointer',
                bgcolor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                transition: 'all 0.15s ease',
                '&:hover': {
                  bgcolor: `${tool.color}1A`,
                  borderColor: tool.color,
                  transform: 'translateY(-1px)',
                },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.85, mb: 0.5 }}>
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: 1.5,
                    bgcolor: `${tool.color}22`,
                    color: tool.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {tool.icon}
                </Box>
                <Typography variant="body2" fontWeight={800} sx={{ color: '#F8FAFC', fontSize: '0.78rem' }}>
                  {tool.label}
                </Typography>
              </Box>
              <Chip
                label={tool.sub}
                size="small"
                sx={{
                  height: 18,
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  bgcolor: 'rgba(255,255,255,0.06)',
                  color: '#94A3B8',
                }}
              />
            </Paper>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
};
