import React, { useState, useMemo } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Paper,
  Button,
  Chip,
  TextField,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Close,
  FolderSpecial,
  Image as ImageIcon,
  InsertDriveFile,
  Link as LinkIcon,
  Code,
  Download,
  ContentCopy,
  Launch,
  Search,
  Description,
  DataObject,
} from '@mui/icons-material';
import { format } from 'date-fns';
import type { ChatMessage } from '../../types';
import { showSuccess } from '../../stores/notificationStore';

interface RoomVaultDrawerProps {
  open: boolean;
  onClose: () => void;
  roomName: string;
  messages: ChatMessage[];
  onJumpToMessage?: (messageId: number) => void;
}

type VaultTab = 'MEDIA' | 'FILES' | 'LINKS' | 'CODE';

export const RoomVaultDrawer: React.FC<RoomVaultDrawerProps> = ({
  open,
  onClose,
  roomName,
  messages,
  onJumpToMessage,
}) => {
  const [activeTab, setActiveTab] = useState<VaultTab>('LINKS');
  const [searchQuery, setSearchQuery] = useState('');

  const mediaMessages = useMemo(() => {
    return messages
      .filter(
        (m) =>
          m.type === 'image' ||
          Boolean(m.mimeType?.startsWith('image/')) ||
          Boolean(m.fileUrl && /\.(png|jpe?g|gif|webp|svg)$/i.test(m.fileName || m.fileUrl))
      )
      .slice()
      .reverse();
  }, [messages]);

  const fileMessages = useMemo(() => {
    return messages
      .filter(
        (m) =>
          m.type === 'file' ||
          m.type === 'p2p_file' ||
          (m.content || '').startsWith('[P2P_FILE:') ||
          (Boolean(m.fileUrl) && !m.mimeType?.startsWith('image/'))
      )
      .slice()
      .reverse();
  }, [messages]);

  const linkEntries = useMemo(() => {
    const entries: Array<{ msg: ChatMessage; url: string }> = [];
    const urlRegex = /https?:\/\/[^\s<>")]+/gi;
    for (const m of messages) {
      const matches = (m.content || '').match(urlRegex);
      if (matches) {
        for (const url of matches) {
          entries.push({ msg: m, url });
        }
      }
    }
    return entries.reverse();
  }, [messages]);

  const codeEntries = useMemo(() => {
    const entries: Array<{ msg: ChatMessage; lang: string; code: string }> = [];
    const codeRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    for (const m of messages) {
      const text = m.content || '';
      let match: RegExpExecArray | null;
      while ((match = codeRegex.exec(text)) !== null) {
        entries.push({
          msg: m,
          lang: match[1] || 'code',
          code: match[2].trim(),
        });
      }
    }
    return entries.reverse();
  }, [messages]);

  const handleJump = (messageId?: number) => {
    if (!messageId || !onJumpToMessage) return;
    onClose();
    setTimeout(() => {
      onJumpToMessage(messageId);
    }, 150);
  };

  const handleCopy = (text: string, label = '클립보드에 복사되었습니다.') => {
    navigator.clipboard.writeText(text);
    showSuccess(label);
  };

  const handleExportRoom = (exportFormat: 'MD' | 'TXT' | 'JSON') => {
    const safeTitle = (roomName || 'beam-room').replace(/[^a-zA-Z0-9가-힣_-]/g, '_');
    const dateStamp = format(new Date(), 'yyyyMMdd_HHmm');
    let content = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'txt';

    if (exportFormat === 'MD') {
      ext = 'md';
      mime = 'text/markdown;charset=utf-8';
      const lines = [
        `# 📁 [${roomName}] 대화방 백업 및 회의록 아카이브`,
        `- 내보낸 시각: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`,
        `- 총 메시지 수: ${messages.length}건 (링크 ${linkEntries.length}건 / 파일 ${fileMessages.length}건 / 코드 ${codeEntries.length}건)`,
        '',
        '---',
        '',
        '## 💬 전체 대화 기록',
        '',
      ];
      for (const m of messages) {
        const t = m.timestamp ? format(new Date(m.timestamp), 'yyyy-MM-dd HH:mm') : '';
        lines.push(`- **[${m.sender}]** \`(${t})\`: ${m.content}`);
      }
      content = lines.join('\n');
    } else if (exportFormat === 'TXT') {
      ext = 'txt';
      const lines = [
        `${roomName} 님과 카카오톡/BEAM 호환 대화 내역`,
        `저장한 날짜 : ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`,
        '',
      ];
      for (const m of messages) {
        const t = m.timestamp ? format(new Date(m.timestamp), 'a h:mm') : '';
        lines.push(`[${m.sender}] [${t}] ${m.content}`);
      }
      content = lines.join('\n');
    } else {
      ext = 'json';
      mime = 'application/json;charset=utf-8';
      content = JSON.stringify(
        {
          roomName,
          exportedAt: new Date().toISOString(),
          totalMessages: messages.length,
          messages,
        },
        null,
        2
      );
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}_archive_${dateStamp}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess(`📥 ${ext.toUpperCase()} 포맷으로 대화방 전체 백업 파일이 저장되었습니다!`);
  };

  const q = searchQuery.trim().toLowerCase();

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 430 },
          bgcolor: 'background.default',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* 헤더 */}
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
          <FolderSpecial sx={{ color: '#F59E0B' }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              무료 무제한 방 서랍 & 1초 백업 (Alt+G)
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              {roomName} • 사진, 파일, 링크, 코드 모아보기 및 마크다운 회의록 추출
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </Box>

      {/* 1초 대화방 전체 백업 & 회의록 내보내기 바 */}
      <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
          📥 1초 대화방 전체 아카이브 / 회의록 다운로드 ({messages.length}건)
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<Description sx={{ fontSize: 15 }} />}
            onClick={() => handleExportRoom('MD')}
            sx={{
              flex: 1,
              fontSize: '0.72rem',
              fontWeight: 800,
              textTransform: 'none',
              bgcolor: '#0284C7',
              '&:hover': { bgcolor: '#0369A1' },
            }}
          >
            마크다운(.md)
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Download sx={{ fontSize: 15 }} />}
            onClick={() => handleExportRoom('TXT')}
            sx={{ flex: 1, fontSize: '0.72rem', fontWeight: 700, textTransform: 'none' }}
          >
            텍스트(.txt)
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<DataObject sx={{ fontSize: 15 }} />}
            onClick={() => handleExportRoom('JSON')}
            sx={{ flex: 1, fontSize: '0.72rem', fontWeight: 700, textTransform: 'none' }}
          >
            JSON 백업
          </Button>
        </Box>
      </Box>

      {/* 검색 및 카테고리 탭 */}
      <Box sx={{ px: 1.75, pt: 1.25, pb: 1, bgcolor: 'background.paper' }}>
        <TextField
          size="small"
          fullWidth
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="방 서랍 내 링크, 파일명, 코드 검색..."
          InputProps={{
            startAdornment: <Search sx={{ fontSize: 18, color: 'text.disabled', mr: 0.75 }} />,
          }}
          sx={{ mb: 1 }}
        />
        <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap' }}>
          <Chip
            icon={<LinkIcon sx={{ fontSize: '14px !important' }} />}
            label={`링크 (${linkEntries.length})`}
            size="small"
            onClick={() => setActiveTab('LINKS')}
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              cursor: 'pointer',
              bgcolor: activeTab === 'LINKS' ? '#0284C7' : 'action.hover',
              color: activeTab === 'LINKS' ? '#fff' : 'text.secondary',
            }}
          />
          <Chip
            icon={<InsertDriveFile sx={{ fontSize: '14px !important' }} />}
            label={`파일/P2P (${fileMessages.length})`}
            size="small"
            onClick={() => setActiveTab('FILES')}
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              cursor: 'pointer',
              bgcolor: activeTab === 'FILES' ? '#10B981' : 'action.hover',
              color: activeTab === 'FILES' ? '#fff' : 'text.secondary',
            }}
          />
          <Chip
            icon={<ImageIcon sx={{ fontSize: '14px !important' }} />}
            label={`사진 (${mediaMessages.length})`}
            size="small"
            onClick={() => setActiveTab('MEDIA')}
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              cursor: 'pointer',
              bgcolor: activeTab === 'MEDIA' ? '#F59E0B' : 'action.hover',
              color: activeTab === 'MEDIA' ? '#fff' : 'text.secondary',
            }}
          />
          <Chip
            icon={<Code sx={{ fontSize: '14px !important' }} />}
            label={`코드 (${codeEntries.length})`}
            size="small"
            onClick={() => setActiveTab('CODE')}
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              cursor: 'pointer',
              bgcolor: activeTab === 'CODE' ? '#8B5CF6' : 'action.hover',
              color: activeTab === 'CODE' ? '#fff' : 'text.secondary',
            }}
          />
        </Box>
      </Box>

      <Divider />

      {/* 콘텐츠 영역 */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 1.75, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {activeTab === 'LINKS' &&
          (linkEntries.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <LinkIcon sx={{ fontSize: 44, color: 'action.disabled', mb: 1 }} />
              <Typography variant="body2" fontWeight={700}>
                공유된 웹 링크가 없습니다.
              </Typography>
            </Box>
          ) : (
            linkEntries
              .filter((e) => !q || e.url.toLowerCase().includes(q) || e.msg.sender.toLowerCase().includes(q))
              .map((entry, idx) => (
                <Paper
                  key={`${entry.msg.id || idx}-${entry.url}`}
                  elevation={0}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderLeft: '4px solid #0284C7',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      {entry.msg.sender} •{' '}
                      {entry.msg.timestamp ? format(new Date(entry.msg.timestamp), 'MM/dd HH:mm') : ''}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.25 }}>
                      <Tooltip title="링크 복사">
                        <IconButton size="small" onClick={() => handleCopy(entry.url, '링크가 복사되었습니다.')}>
                          <ContentCopy sx={{ fontSize: 14 }} />
                        </IconButton>
                      </Tooltip>
                      {entry.msg.id && onJumpToMessage && (
                        <Tooltip title="대화 위치로 이동">
                          <IconButton size="small" color="primary" onClick={() => handleJump(entry.msg.id)}>
                            <Launch sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Box>
                  <Typography
                    component="a"
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="body2"
                    sx={{
                      color: '#0284C7',
                      fontWeight: 700,
                      wordBreak: 'break-all',
                      textDecoration: 'none',
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    {entry.url}
                  </Typography>
                </Paper>
              ))
          ))}

        {activeTab === 'FILES' &&
          (fileMessages.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <InsertDriveFile sx={{ fontSize: 44, color: 'action.disabled', mb: 1 }} />
              <Typography variant="body2" fontWeight={700}>
                공유된 일반 파일 및 P2P 대용량 파일이 없습니다.
              </Typography>
            </Box>
          ) : (
            fileMessages
              .filter((m) => !q || (m.fileName || m.content || '').toLowerCase().includes(q))
              .map((msg, idx) => {
                let label = msg.fileName || '첨부 파일';
                if ((msg.content || '').startsWith('[P2P_FILE:')) {
                  try {
                    const parsed = JSON.parse(msg.content.slice(10, -1));
                    label = `⚡ [P2P 무제한 파일] ${parsed.fileName || '대용량 파일'}`;
                  } catch {
                    label = '⚡ [P2P 무제한 파일]';
                  }
                }
                return (
                  <Paper
                    key={msg.id || idx}
                    elevation={0}
                    sx={{
                      p: 1.25,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderLeft: '4px solid #10B981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" fontWeight={700} noWrap>
                        {label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {msg.sender} • {msg.timestamp ? format(new Date(msg.timestamp), 'MM/dd HH:mm') : ''}
                      </Typography>
                    </Box>
                    {msg.id && onJumpToMessage && (
                      <IconButton size="small" color="primary" onClick={() => handleJump(msg.id)}>
                        <Launch sx={{ fontSize: 15 }} />
                      </IconButton>
                    )}
                  </Paper>
                );
              })
          ))}

        {activeTab === 'MEDIA' &&
          (mediaMessages.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <ImageIcon sx={{ fontSize: 44, color: 'action.disabled', mb: 1 }} />
              <Typography variant="body2" fontWeight={700}>
                공유된 이미지/스케치 미디어가 없습니다.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              {mediaMessages.map((msg, idx) => (
                <Paper
                  key={msg.id || idx}
                  elevation={0}
                  onClick={() => handleJump(msg.id)}
                  sx={{
                    p: 0.75,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    cursor: 'pointer',
                  }}
                >
                  {msg.fileUrl && (
                    <Box
                      component="img"
                      src={msg.fileUrl}
                      alt={msg.fileName || 'media'}
                      sx={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 1 }}
                    />
                  )}
                  <Typography variant="caption" display="block" noWrap sx={{ mt: 0.5, fontWeight: 700 }}>
                    {msg.sender}
                  </Typography>
                </Paper>
              ))}
            </Box>
          ))}

        {activeTab === 'CODE' &&
          (codeEntries.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <Code sx={{ fontSize: 44, color: 'action.disabled', mb: 1 }} />
              <Typography variant="body2" fontWeight={700}>
                공유된 코드 스니펫(```)이 없습니다.
              </Typography>
            </Box>
          ) : (
            codeEntries
              .filter((c) => !q || c.code.toLowerCase().includes(q) || c.lang.toLowerCase().includes(q))
              .map((entry, idx) => (
                <Paper
                  key={`${entry.msg.id || idx}-code-${idx}`}
                  elevation={0}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderLeft: '4px solid #8B5CF6',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                    <Chip
                      label={entry.lang}
                      size="small"
                      sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }}
                    />
                    <Box sx={{ display: 'flex', gap: 0.25 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleCopy(entry.code, '코드 스니펫이 복사되었습니다.')}
                      >
                        <ContentCopy sx={{ fontSize: 14 }} />
                      </IconButton>
                      {entry.msg.id && onJumpToMessage && (
                        <IconButton size="small" color="primary" onClick={() => handleJump(entry.msg.id)}>
                          <Launch sx={{ fontSize: 14 }} />
                        </IconButton>
                      )}
                    </Box>
                  </Box>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      p: 1,
                      borderRadius: 1,
                      bgcolor: '#0F172A',
                      color: '#E2E8F0',
                      fontSize: '0.74rem',
                      overflowX: 'auto',
                      maxHeight: 130,
                    }}
                  >
                    {entry.code}
                  </Box>
                </Paper>
              ))
          ))}
      </Box>
    </Drawer>
  );
};
