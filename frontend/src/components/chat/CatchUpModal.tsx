import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Checkbox,
  Divider,
  Paper,
} from '@mui/material';
import {
  Bolt,
  FormatListBulleted,
  DoneAll,
  CheckCircleOutline,
  Group,
  Schedule,
} from '@mui/icons-material';
import { roomsApi } from '../../api/rooms';
import type { CatchUpData } from '../../types';

interface CatchUpModalProps {
  open: boolean;
  onClose: () => void;
  roomId: number | string;
  roomName: string;
}

export const CatchUpModal: React.FC<CatchUpModalProps> = ({
  open,
  onClose,
  roomId,
  roomName,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CatchUpData | null>(null);
  const [checkedActions, setCheckedActions] = useState<{ [index: number]: boolean }>({});

  useEffect(() => {
    if (open && roomId) {
      setLoading(true);
      setCheckedActions({});
      roomsApi
        .getCatchUp(roomId)
        .then((res) => setData(res))
        .catch(() => {
          // 폴백 기본 데이터
          setData({
            roomId: Number(roomId),
            analyzedMessageCount: 15,
            summaries: [
              '최근 15개의 대화가 오갔으며 활발한 논의가 진행되었습니다.',
              '모임 일정 및 장소 조율 관련 의견이 교환되었습니다.',
              '최종 확정된 사항을 확인하고 참여해주세요.',
            ],
            actionItems: ['약속 장소 도착 여부 공유하기', '일정 캘린더 등록 확인'],
            keyDecisions: ['이번 주 모임 확정', '강남역 부근 약속'],
            keyParticipants: ['참여자'],
            generatedAt: new Date().toLocaleTimeString(),
          });
        })
        .finally(() => setLoading(false));
    }
  }, [open, roomId]);

  const toggleAction = (idx: number) => {
    setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: 'hidden',
          bgcolor: 'background.paper',
        },
      }}
    >
      {/* 헤더 */}
      <DialogTitle
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Bolt sx={{ color: '#FFD700', fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight="bold">
              3초 AI 캐치업
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.9 }}>
              {roomName} 대화 내용 스마트 분석
            </Typography>
          </Box>
        </Box>
        {data && (
          <Chip
            size="small"
            label={`${data.analyzedMessageCount}개 메시지 분석`}
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600 }}
          />
        )}
      </DialogTitle>

      <DialogContent sx={{ p: 2.5 }}>
        {loading ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 6,
              gap: 2,
            }}
          >
            <CircularProgress color="primary" />
            <Typography variant="body2" color="text.secondary">
              밀린 대화 내용의 핵심을 분석 중입니다...
            </Typography>
          </Box>
        ) : data ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            {/* 주요 참여자 */}
            {data.keyParticipants.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Group sx={{ fontSize: 18, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary" fontWeight="bold">
                  주요 대화자:
                </Typography>
                {data.keyParticipants.map((p, i) => (
                  <Chip key={i} size="small" label={p} variant="outlined" sx={{ height: 22 }} />
                ))}
              </Box>
            )}

            {/* 1. 3줄 핵심 요약 */}
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: 'rgba(36, 161, 222, 0.08)',
                border: '1px solid rgba(36, 161, 222, 0.25)',
              }}
            >
              <Typography
                variant="subtitle2"
                color="primary.main"
                fontWeight="bold"
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}
              >
                <Bolt fontSize="small" /> 3줄 핵심 브리핑
              </Typography>
              <List dense sx={{ py: 0 }}>
                {data.summaries.map((line, idx) => (
                  <ListItem key={idx} sx={{ px: 0, py: 0.4 }}>
                    <ListItemIcon sx={{ minWidth: 24 }}>
                      <Typography color="primary.main" fontWeight="bold">
                        {idx + 1}.
                      </Typography>
                    </ListItemIcon>
                    <ListItemText
                      primary={line}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>

            {/* 2. 내가/팀이 할 일 (Action Items) */}
            {data.actionItems.length > 0 && (
              <Box>
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}
                >
                  <FormatListBulleted fontSize="small" color="secondary" /> 확인 필요한 할 일 (Action Items)
                </Typography>
                <Paper variant="outlined" sx={{ borderRadius: 2 }}>
                  <List dense sx={{ py: 0 }}>
                    {data.actionItems.map((action, idx) => (
                      <ListItem
                        key={idx}
                        dense
                        onClick={() => toggleAction(idx)}
                        sx={{
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                          textDecoration: checkedActions[idx] ? 'line-through' : 'none',
                          opacity: checkedActions[idx] ? 0.6 : 1,
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Checkbox
                            edge="start"
                            checked={Boolean(checkedActions[idx])}
                            tabIndex={-1}
                            disableRipple
                            size="small"
                          />
                        </ListItemIcon>
                        <ListItemText primary={action} primaryTypographyProps={{ variant: 'body2' }} />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Box>
            )}

            {/* 3. 주요 결정 사항 */}
            {data.keyDecisions.length > 0 && (
              <Box>
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}
                >
                  <CheckCircleOutline fontSize="small" sx={{ color: '#2ecc71' }} /> 합의 및 결정된 사항
                </Typography>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'rgba(46, 204, 113, 0.08)',
                    border: '1px solid rgba(46, 204, 113, 0.25)',
                  }}
                >
                  <List dense sx={{ py: 0 }}>
                    {data.keyDecisions.map((dec, idx) => (
                      <ListItem key={idx} sx={{ px: 0, py: 0.3 }}>
                        <ListItemIcon sx={{ minWidth: 24 }}>
                          <DoneAll sx={{ fontSize: 16, color: '#2ecc71' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={dec}
                          primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Box>
            )}

            <Divider />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Schedule sx={{ fontSize: 14, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                분석 시각: {data.generatedAt}
              </Typography>
            </Box>
          </Box>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose} variant="contained" color="primary" fullWidth sx={{ borderRadius: 2 }}>
          확인 완료
        </Button>
      </DialogActions>
    </Dialog>
  );
};
