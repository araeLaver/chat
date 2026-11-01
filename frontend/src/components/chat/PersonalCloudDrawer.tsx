import React, { useState, useEffect, useMemo } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Paper,
  Button,
  TextField,
  Chip,
  Tooltip,
  Checkbox,
  Divider,
} from '@mui/material';
import {
  Close,
  CloudDone,
  Add,
  Send,
  ContentCopy,
  DeleteOutline,
  CheckBoxOutlineBlank,
  CheckBox,
  Launch,
  Search,
} from '@mui/icons-material';
import { apiClient } from '../../api/axios';
import { showSuccess } from '../../stores/notificationStore';

export type CloudItemCategory = 'MEMO' | 'TODO' | 'LINK' | 'FINANCE' | 'CLIP';

export interface CloudVaultItem {
  id: string;
  content: string;
  category: CloudItemCategory;
  completed?: boolean;
  sourceSender?: string;
  sourceRoomName?: string;
  messageId?: number;
  createdAt: string;
}

const STORAGE_KEY = 'beam_personal_cloud_vault_v1';

export function detectCloudCategory(text: string, isTodoMode?: boolean): CloudItemCategory {
  if (isTodoMode || /^(\[ \]|\[x\]|할일:|TODO:)/i.test(text.trim())) {
    return 'TODO';
  }
  if (/https?:\/\/[^\s]+/i.test(text)) {
    return 'LINK';
  }
  if (/(국민|신한|우리|하나|농협|기업|카카오뱅크|토스뱅크|케이뱅크|\d{3,6}-\d{2,6}-\d{3,8}|01[016789]-\d{3,4}-\d{4})/.test(text)) {
    return 'FINANCE';
  }
  return 'MEMO';
}

export function loadCloudVaultItems(): CloudVaultItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults: CloudVaultItem[] = [
        {
          id: 'welcome-todo',
          content: '팀 회의 전 주간 스프린트 안건 정리하기',
          category: 'TODO',
          completed: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'welcome-finance',
          content: '자주 쓰는 정산 계좌: 토스뱅크 1000-1234-5678',
          category: 'FINANCE',
          createdAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveCloudVaultItems(items: CloudVaultItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function addClipToCloudVault(item: Omit<CloudVaultItem, 'id' | 'createdAt'>) {
  const current = loadCloudVaultItems();
  const next: CloudVaultItem = {
    ...item,
    id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...current];
  saveCloudVaultItems(updated);
  window.dispatchEvent(new CustomEvent('beam:cloud-vault-updated'));
  return next;
}

interface PersonalCloudDrawerProps {
  open: boolean;
  onClose: () => void;
  onSendToCurrentRoom?: (content: string) => void;
  onJumpToMessage?: (messageId: number) => void;
}

export const PersonalCloudDrawer: React.FC<PersonalCloudDrawerProps> = ({
  open,
  onClose,
  onSendToCurrentRoom,
  onJumpToMessage,
}) => {
  const [items, setItems] = useState<CloudVaultItem[]>(() => loadCloudVaultItems());
  const [inputText, setInputText] = useState('');
  const [isTodoInput, setIsTodoInput] = useState(false);
  const [filterTab, setFilterTab] = useState<'ALL' | CloudItemCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const syncWithServerStars = async () => {
    const localItems = loadCloudVaultItems();
    try {
      const res = await apiClient.get('/api/v1/stars/my?page=0&size=50');
      const serverStars: any[] = res.data?.starredMessages || [];
      const existingMsgIds = new Set(localItems.map((i) => i.messageId).filter(Boolean));
      let added = false;

      for (const star of serverStars) {
        if (star.messageId && !existingMsgIds.has(star.messageId)) {
          localItems.unshift({
            id: `star-${star.id || star.messageId}`,
            content: star.note || `별표 메시지 #${star.messageId}`,
            category: 'CLIP',
            messageId: star.messageId,
            sourceRoomName: star.roomId ? `방 #${star.roomId}` : undefined,
            createdAt: star.createdAt || new Date().toISOString(),
          });
          added = true;
        }
      }

      if (added) {
        saveCloudVaultItems(localItems);
      }
      setItems([...localItems]);
    } catch {
      setItems([...localItems]);
    }
  };

  useEffect(() => {
    if (open) {
      syncWithServerStars();
    }
  }, [open]);

  useEffect(() => {
    const handleVaultUpdated = () => {
      setItems(loadCloudVaultItems());
    };
    window.addEventListener('beam:cloud-vault-updated', handleVaultUpdated);
    return () => {
      window.removeEventListener('beam:cloud-vault-updated', handleVaultUpdated);
    };
  }, []);

  const handleAddItem = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    const category = detectCloudCategory(trimmed, isTodoInput);
    const newItem: CloudVaultItem = {
      id: `memo-${Date.now()}`,
      content: trimmed,
      category,
      completed: category === 'TODO' ? false : undefined,
      createdAt: new Date().toISOString(),
    };
    const updated = [newItem, ...items];
    setItems(updated);
    saveCloudVaultItems(updated);
    setInputText('');
    showSuccess(
      category === 'TODO'
        ? '✅ 나만의 할일 목록에 추가되었습니다.'
        : '☁️ 나와의 클라우드 서랍에 저장되었습니다.'
    );
  };

  const handleToggleTodo = (id: string) => {
    const updated = items.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setItems(updated);
    saveCloudVaultItems(updated);
  };

  const handleDelete = (id: string) => {
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    saveCloudVaultItems(updated);
    showSuccess('서랍에서 삭제되었습니다.');
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
    showSuccess('클립보드에 복사되었습니다.');
  };

  const handleShareToRoom = (content: string) => {
    if (!onSendToCurrentRoom) return;
    onSendToCurrentRoom(content);
    showSuccess('📤 현재 대화방으로 즉시 전송했습니다!');
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTab !== 'ALL' && item.category !== filterTab) return false;
      if (searchQuery.trim()) {
        return item.content.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });
  }, [items, filterTab, searchQuery]);

  const categoryBadge = (cat: CloudItemCategory) => {
    switch (cat) {
      case 'TODO':
        return { label: '✅ 할일', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' };
      case 'LINK':
        return { label: '🔗 링크', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)' };
      case 'FINANCE':
        return { label: '💳 계좌/번호', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' };
      case 'CLIP':
        return { label: '📌 대화클립', color: '#A855F7', bg: 'rgba(168, 85, 247, 0.14)' };
      default:
        return { label: '📝 메모', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.14)' };
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 410 },
          bgcolor: 'background.default',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* 상단 헤더 */}
      <Box
        sx={{
          px: 2,
          py: 1.75,
          bgcolor: '#0F172A',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CloudDone sx={{ color: '#38BDF8' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              나만의 클라우드 서랍 (나와의 채팅)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              대화방을 나가지 않고 1초 메모 · 클리핑 · 현재 방으로 바로 공유 (Alt+M)
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </Box>

      {/* 빠른 메모 / 할일 입력 영역 */}
      <Box sx={{ p: 1.75, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <TextField
          size="small"
          fullWidth
          multiline
          maxRows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleAddItem();
            }
          }}
          placeholder={
            isTodoInput
              ? '체크할 할일(To-Do)을 입력하고 Enter를 누르세요...'
              : '메모, 계좌번호, 링크, 코드 스니펫을 즉시 적어두세요 (Enter로 저장)'
          }
          sx={{ mb: 1 }}
        />
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Chip
            icon={isTodoInput ? <CheckBox fontSize="small" /> : <CheckBoxOutlineBlank fontSize="small" />}
            label="할일(To-Do) 체크리스트로 추가"
            size="small"
            onClick={() => setIsTodoInput(!isTodoInput)}
            sx={{
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: isTodoInput ? 'rgba(16, 185, 129, 0.16)' : 'action.hover',
              color: isTodoInput ? '#10B981' : 'text.secondary',
            }}
          />
          <Button
            size="small"
            variant="contained"
            startIcon={<Add />}
            disabled={!inputText.trim()}
            onClick={handleAddItem}
            sx={{
              borderRadius: 2,
              fontWeight: 700,
              textTransform: 'none',
              bgcolor: '#0284C7',
              '&:hover': { bgcolor: '#0369A1' },
            }}
          >
            서랍에 보관
          </Button>
        </Box>
      </Box>

      {/* 검색 및 카테고리 필터 바 */}
      <Box sx={{ px: 1.75, pt: 1.25, pb: 1, bgcolor: 'background.paper' }}>
        <TextField
          size="small"
          fullWidth
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="서랍 내 메모, 계좌, 링크 빠른 검색..."
          InputProps={{
            startAdornment: <Search sx={{ fontSize: 18, color: 'text.disabled', mr: 0.75 }} />,
          }}
          sx={{ mb: 1 }}
        />
        <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: `전체 (${items.length})` },
            { key: 'TODO', label: '✅ 할일' },
            { key: 'FINANCE', label: '💳 계좌/번호' },
            { key: 'LINK', label: '🔗 링크' },
            { key: 'CLIP', label: '📌 대화클립' },
          ].map((tab) => (
            <Chip
              key={tab.key}
              label={tab.label}
              size="small"
              onClick={() => setFilterTab(tab.key as any)}
              sx={{
                height: 24,
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                bgcolor: filterTab === tab.key ? '#0284C7' : 'action.hover',
                color: filterTab === tab.key ? '#fff' : 'text.secondary',
              }}
            />
          ))}
        </Box>
      </Box>

      <Divider />

      {/* 보관 목록 */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 1.75, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {filteredItems.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 7, color: 'text.secondary' }}>
            <CloudDone sx={{ fontSize: 48, color: 'action.disabled', mb: 1 }} />
            <Typography variant="body2" fontWeight={700}>
              보관된 클라우드 메모가 없습니다.
            </Typography>
            <Typography variant="caption" color="text.disabled">
              위 입력창에 메모를 적거나, 채팅 말풍선 옆 ⭐/☁️ 버튼으로 1초 만에 클리핑하세요!
            </Typography>
          </Box>
        ) : (
          filteredItems.map((item) => {
            const badge = categoryBadge(item.category);
            return (
              <Paper
                key={item.id}
                elevation={0}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderLeft: `4px solid ${badge.color}`,
                  bgcolor: 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Chip
                      label={badge.label}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.67rem',
                        fontWeight: 700,
                        bgcolor: badge.bg,
                        color: badge.color,
                      }}
                    />
                    {item.sourceSender && (
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        from {item.sourceSender}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                    {onSendToCurrentRoom && (
                      <Tooltip title="현재 대화방으로 1초 전송">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleShareToRoom(item.content)}
                        >
                          <Send sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="클립보드 복사">
                      <IconButton size="small" onClick={() => handleCopy(item.content)}>
                        <ContentCopy sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                    {item.messageId && onJumpToMessage && (
                      <Tooltip title="원본 메시지 위치로 이동">
                        <IconButton
                          size="small"
                          onClick={() => {
                            onClose();
                            setTimeout(() => onJumpToMessage(item.messageId!), 150);
                          }}
                        >
                          <Launch sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="삭제">
                      <IconButton size="small" color="error" onClick={() => handleDelete(item.id)}>
                        <DeleteOutline sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                  {item.category === 'TODO' && (
                    <Checkbox
                      size="small"
                      checked={Boolean(item.completed)}
                      onChange={() => handleToggleTodo(item.id)}
                      sx={{ p: 0.25, mt: 0.1, color: '#10B981', '&.Mui-checked': { color: '#10B981' } }}
                    />
                  )}
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '0.84rem',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      textDecoration: item.completed ? 'line-through' : 'none',
                      color: item.completed ? 'text.disabled' : 'text.primary',
                      flex: 1,
                    }}
                  >
                    {item.content}
                  </Typography>
                </Box>
              </Paper>
            );
          })
        )}
      </Box>
    </Drawer>
  );
};
