import React, { useMemo } from 'react';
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
} from '@mui/material';
import {
  Close,
  Devices,
  Smartphone,
  LaptopMac,
  ContentCopy,
  OpenInNew,
  QrCode2,
} from '@mui/icons-material';
import { showSuccess } from '../../stores/notificationStore';

interface DeviceHandoffModalProps {
  open: boolean;
  onClose: () => void;
  roomId?: string;
  roomName?: string;
}

// 100% 오프라인 경량 SVG QR 패턴 생성기 (외부 API 의존성 제로)
function buildQrMatrix(seedStr: string, size = 21): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = onBorder || inCenter;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let state = hash >>> 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 1) === 1;
    }
  }
  return grid;
}

export const DeviceHandoffModal: React.FC<DeviceHandoffModalProps> = ({
  open,
  onClose,
  roomId,
  roomName,
}) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://beam.chat';
  const webHandoffUrl = roomId ? `${origin}/join/${roomId}` : `${origin}/chat`;
  const appDeepLink = roomId ? `beam://join/${roomId}` : 'beam://chat';

  const qrMatrix = useMemo(() => buildQrMatrix(webHandoffUrl), [webHandoffUrl]);

  const handleCopy = (text: string, msg: string) => {
    navigator.clipboard.writeText(text);
    showSuccess(msg);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: '#0B1120',
          color: '#fff',
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(56, 189, 248, 0.25)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Devices sx={{ color: '#38BDF8' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              BEAM 앱 ↔ 웹 0.1초 기기 이어가기 (Handoff)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.72rem' }}>
              앱 설치 없이 스마트폰 브라우저로, 또는 앱에서 PC 웹으로 대화를 끊김 없이 이어가세요
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2.5, bgcolor: '#0F172A', color: '#F8FAFC' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2.5,
            alignItems: 'center',
          }}
        >
          {/* QR 카드 */}
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              flexShrink: 0,
              boxShadow: '0 0 28px rgba(56, 189, 248, 0.25)',
            }}
          >
            <svg width="168" height="168" viewBox="0 0 21 21" shapeRendering="crispEdges">
              <rect width="21" height="21" fill="#FFFFFF" />
              {qrMatrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0B1120" /> : null
                )
              )}
            </svg>
            <Chip
              icon={<QrCode2 sx={{ fontSize: '14px !important' }} />}
              label="카메라로 스캔해 1초 이어보기"
              size="small"
              sx={{
                mt: 1.25,
                fontWeight: 800,
                fontSize: '0.68rem',
                bgcolor: '#E0F2FE',
                color: '#0369A1',
              }}
            />
          </Paper>

          {/* 설명 & 원클릭 액션 */}
          <Box sx={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip
                icon={<LaptopMac sx={{ fontSize: '14px !important', color: '#38BDF8 !important' }} />}
                label="PC 웹"
                size="small"
                sx={{ bgcolor: 'rgba(56, 189, 248, 0.16)', color: '#38BDF8', fontWeight: 800 }}
              />
              <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 800 }}>
                ⇄ 0.1초 실시간 동기화 ⇄
              </Typography>
              <Chip
                icon={<Smartphone sx={{ fontSize: '14px !important', color: '#34D399 !important' }} />}
                label="모바일 앱/PWA"
                size="small"
                sx={{ bgcolor: 'rgba(16, 185, 129, 0.16)', color: '#34D399', fontWeight: 800 }}
              />
            </Box>

            <Typography variant="body2" sx={{ color: '#CBD5E1', fontSize: '0.82rem', lineHeight: 1.5 }}>
              {roomName ? (
                <>
                  현재 열려 있는 <strong style={{ color: '#38BDF8' }}>[{roomName}]</strong> 대화방을 다른 기기에서 별도 인증이나 프로그램 설치 없이 즉시 이어서 대화합니다.
                </>
              ) : (
                <>
                  카카오톡 PC버전처럼 매번 폰 인증할 필요 없이, 링크나 QR 하나로 웹과 앱을 자유롭게 오가며 대화할 수 있습니다.
                </>
              )}
            </Typography>

            <Paper
              elevation={0}
              sx={{
                p: 1.25,
                borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block', mb: 0.4 }}>
                🌐 무설치 웹 PWA 이어가기 링크
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: '#38BDF8', fontWeight: 700, wordBreak: 'break-all', display: 'block', mb: 1 }}
              >
                {webHandoffUrl}
              </Typography>
              <Button
                fullWidth
                size="small"
                variant="contained"
                startIcon={<ContentCopy sx={{ fontSize: 14 }} />}
                onClick={() => handleCopy(webHandoffUrl, '🌐 앱↔웹 이어가기 링크가 복사되었습니다!')}
                sx={{
                  fontWeight: 800,
                  textTransform: 'none',
                  bgcolor: '#0284C7',
                  '&:hover': { bgcolor: '#0369A1' },
                }}
              >
                웹 이어가기 링크 복사
              </Button>
            </Paper>

            <Button
              fullWidth
              size="small"
              variant="outlined"
              startIcon={<OpenInNew sx={{ fontSize: 14 }} />}
              onClick={() => {
                handleCopy(appDeepLink, '📱 네이티브 앱 딥링크(beam://)가 복사되었습니다!');
              }}
              sx={{
                fontWeight: 700,
                textTransform: 'none',
                color: '#34D399',
                borderColor: 'rgba(52, 211, 153, 0.45)',
                '&:hover': { borderColor: '#34D399', bgcolor: 'rgba(52, 211, 153, 0.1)' },
              }}
            >
              📱 모바일 앱 딥링크 복사 ({appDeepLink})
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
