import React, { useState, useMemo } from 'react';
import {
  Paper,
  Box,
  Typography,
  Chip,
  IconButton,
  TextField,
  Button,
  Divider,
} from '@mui/material';
import {
  FlashOn,
  Add,
  DeleteOutline,
  Close,
} from '@mui/icons-material';
import { showSuccess } from '../../stores/notificationStore';

export interface SlashSnippet {
  command: string;
  label: string;
  text: string;
  actionType?: 'INSERT' | 'OPEN_ACTION_MODAL' | 'OPEN_SKETCH_MODAL';
  isCustom?: boolean;
}

const STORAGE_KEY = 'beam_slash_snippets_v1';

const DEFAULT_SNIPPETS: SlashSnippet[] = [
  {
    command: '/계좌',
    label: '💳 정산 계좌 안내',
    text: '💳 정산 계좌 안내드립니다: 토스뱅크 1000-1234-5678 (확인 후 송금 부탁드립니다 🙏)',
    actionType: 'INSERT',
  },
  {
    command: '/회의',
    label: '📅 주간 회의 호출',
    text: '📅 [회의 안내] 잠시 후 주간 싱크 미팅을 시작합니다. 모두 입장 부탁드립니다!',
    actionType: 'INSERT',
  },
  {
    command: '/공지',
    label: '📢 필독 공지 템플릿',
    text: '📢 [필독 공지] 주요 안내 사항을 공유드립니다:\n1. \n2. ',
    actionType: 'INSERT',
  },
  {
    command: '/퇴근',
    label: '🙌 업무 종료 인사',
    text: '🙌 오늘 업무 마무리하고 먼저 퇴근해보겠습니다. 다들 고생 많으셨습니다!',
    actionType: 'INSERT',
  },
  {
    command: '/투표',
    label: '📊 실시간 투표 만들기',
    text: '대화방 내 실시간 투표 생성 창 열기',
    actionType: 'OPEN_ACTION_MODAL',
  },
  {
    command: '/정산',
    label: '💸 1초 N빵 더치페이',
    text: '1/N 자동 계산 및 토스 송금 카드 생성 창 열기',
    actionType: 'OPEN_ACTION_MODAL',
  },
  {
    command: '/약속',
    label: '📅 1초 약속 시간 맞추기',
    text: '그룹 최적 약속 시간 매처 및 구글 캘린더 카드 생성 창 열기',
    actionType: 'OPEN_ACTION_MODAL',
  },
  {
    command: '/할일',
    label: '✅ 1초 공동 체크리스트',
    text: '여행 준비물·장보기·QA 공동 체크리스트 카드 생성 창 열기',
    actionType: 'OPEN_ACTION_MODAL',
  },
  {
    command: '/스케치',
    label: '🎨 1초 화이트보드 스케치',
    text: '인룸 화이트보드 및 약도 스케치 캔버스 열기',
    actionType: 'OPEN_SKETCH_MODAL',
  },
];

export function loadCustomSnippets(): SlashSnippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomSnippets(list: SlashSnippet[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

interface SlashCommandPaletteProps {
  query: string;
  onSelectSnippet: (snippet: SlashSnippet) => void;
  onClose: () => void;
}

export const SlashCommandPalette: React.FC<SlashCommandPaletteProps> = ({
  query,
  onSelectSnippet,
  onClose,
}) => {
  const [customSnippets, setCustomSnippets] = useState<SlashSnippet[]>(() => loadCustomSnippets());
  const [isAdding, setIsAdding] = useState(false);
  const [newCmd, setNewCmd] = useState('');
  const [newText, setNewText] = useState('');

  const allSnippets = useMemo(() => {
    return [...customSnippets, ...DEFAULT_SNIPPETS];
  }, [customSnippets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === '/') return allSnippets;
    return allSnippets.filter(
      (s) =>
        s.command.toLowerCase().includes(q) ||
        s.label.toLowerCase().includes(q) ||
        s.text.toLowerCase().includes(q)
    );
  }, [allSnippets, query]);

  const handleAddCustom = () => {
    const cleanCmd = newCmd.trim().startsWith('/') ? newCmd.trim() : `/${newCmd.trim()}`;
    if (cleanCmd.length < 2 || !newText.trim()) return;
    const item: SlashSnippet = {
      command: cleanCmd,
      label: `⚡ ${cleanCmd.slice(1)}`,
      text: newText.trim(),
      actionType: 'INSERT',
      isCustom: true,
    };
    const updated = [item, ...customSnippets.filter((s) => s.command !== cleanCmd)];
    setCustomSnippets(updated);
    saveCustomSnippets(updated);
    setNewCmd('');
    setNewText('');
    setIsAdding(false);
    showSuccess(`새 단축어(${cleanCmd})가 등록되었습니다.`);
  };

  const handleDeleteCustom = (command: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customSnippets.filter((s) => s.command !== command);
    setCustomSnippets(updated);
    saveCustomSnippets(updated);
  };

  return (
    <Paper
      elevation={6}
      sx={{
        mb: 1,
        p: 1.25,
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        maxHeight: 280,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <FlashOn sx={{ fontSize: 16, color: '#0284C7' }} />
          <Typography variant="caption" fontWeight={800} color="primary">
            1초 슬래시(/) 단축어 & 상용구 스니펫
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Button
            size="small"
            startIcon={<Add sx={{ fontSize: 14 }} />}
            onClick={() => setIsAdding(!isAdding)}
            sx={{ py: 0, px: 0.8, fontSize: '0.68rem', fontWeight: 700, textTransform: 'none' }}
          >
            {isAdding ? '취소' : '내 상용구 추가'}
          </Button>
          <IconButton size="small" onClick={onClose} sx={{ p: 0.25 }}>
            <Close sx={{ fontSize: 15 }} />
          </IconButton>
        </Box>
      </Box>

      {isAdding && (
        <Box sx={{ display: 'flex', gap: 0.75, mb: 1, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="/단축어"
            value={newCmd}
            onChange={(e) => setNewCmd(e.target.value)}
            sx={{ width: 105 }}
          />
          <TextField
            size="small"
            fullWidth
            placeholder="자동 입력할 상용구 내용 (계좌, 줌 링크, 인사말 등)"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
          />
          <Button
            size="small"
            variant="contained"
            onClick={handleAddCustom}
            disabled={!newCmd.trim() || !newText.trim()}
            sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}
          >
            저장
          </Button>
        </Box>
      )}

      <Divider sx={{ mb: 0.75 }} />

      <Box sx={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {filtered.map((item) => (
          <Box
            key={item.command}
            onClick={() => onSelectSnippet(item)}
            sx={{
              px: 1,
              py: 0.65,
              borderRadius: 1.5,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
              <Chip
                label={item.command}
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  bgcolor: 'rgba(2, 132, 199, 0.14)',
                  color: '#0284C7',
                }}
              />
              <Typography variant="caption" fontWeight={700} sx={{ whiteSpace: 'nowrap' }}>
                {item.label}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
                sx={{ flex: 1, fontSize: '0.72rem' }}
              >
                — {item.text}
              </Typography>
            </Box>
            {item.isCustom && (
              <IconButton
                size="small"
                color="error"
                onClick={(e) => handleDeleteCustom(item.command, e)}
                sx={{ p: 0.25 }}
              >
                <DeleteOutline sx={{ fontSize: 15 }} />
              </IconButton>
            )}
          </Box>
        ))}
      </Box>
    </Paper>
  );
};
