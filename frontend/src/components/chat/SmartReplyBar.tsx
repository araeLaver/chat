import React, { useMemo, useState, useEffect } from 'react';
import { Box, Chip, Typography, IconButton } from '@mui/material';
import { AutoAwesome, Close } from '@mui/icons-material';
import type { ChatMessage } from '../../types';

interface SmartReplyBarProps {
  messages: ChatMessage[];
  currentUsername?: string;
  onSelectReply: (replyText: string) => void;
}

export function getSmartRepliesForMessage(msg?: ChatMessage): string[] {
  if (!msg || !msg.content) return [];
  const text = msg.content.trim();

  // 1. 투표 메시지
  if ((msg.type as string) === 'POLL' || text.startsWith('[POLL:')) {
    return [
      '📊 투표 완료했습니다!',
      '👍 좋은 의견이네요, 찬성합니다!',
      '결과 공유 감사합니다 🙏',
    ];
  }

  // 2. 정산(N빵) 메시지 또는 계좌번호 포함
  if (
    (msg.type as string) === 'BILL' ||
    text.startsWith('[BILL:') ||
    /(국민|신한|우리|하나|농협|카카오|토스|은행|\d{3,6}-\d{2,6}-\d+)/.test(text)
  ) {
    return [
      '💸 방금 입금 완료했습니다!',
      '확인했습니다! 오늘 중으로 송금할게요 🙌',
      '총무님 정산 고생 많으셨어요 🙏',
    ];
  }

  // 3. P2P 파일 또는 첨부파일
  if (
    (msg.type as string) === 'P2P_FILE' ||
    text.startsWith('[P2P_FILE:') ||
    msg.type === 'file' ||
    msg.type === 'image'
  ) {
    return [
      '📁 파일 잘 받았습니다, 감사합니다!',
      '내용 확인 후 피드백 드릴게요 👍',
      '고화질 공유 감사합니다 ✨',
    ];
  }

  // 4. 일정 / 시간 / 약속 질문
  if (/(몇\s*시|언제|만날|시간\s*되|약속|내일|오늘\s*저녁|모레)/.test(text)) {
    return [
      '👍 네, 그 시간 좋습니다!',
      '📍 약속 장소에서 뵙겠습니다!',
      '잠시만요, 일정 확인 후 바로 말씀드릴게요!',
    ];
  }

  // 5. 질문형 메시지 (?)
  if (text.includes('?') || /(할까요|어때요|가능한가요|있으신가요|부탁드)/.test(text)) {
    return [
      '✅ 네, 확인했습니다! 바로 진행할게요.',
      '👍 좋습니다, 동의합니다!',
      '잠시 후 확인해서 답변드리겠습니다.',
    ];
  }

  // 6. 기본 스마트 답장
  if (text.length >= 2) {
    return [
      '✅ 확인했습니다!',
      '👍 감사합니다!',
      '네, 알겠습니다 🙌',
    ];
  }

  return [];
}

export const SmartReplyBar: React.FC<SmartReplyBarProps> = ({
  messages,
  currentUsername,
  onSelectReply,
}) => {
  const [dismissedMsgId, setDismissedMsgId] = useState<string | number | null>(null);

  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : undefined;
  const lastMsgKey = lastMessage?.id || lastMessage?.timestamp || null;

  useEffect(() => {
    // 새로운 메시지가 오면 숨김 해제
    if (lastMsgKey && lastMsgKey !== dismissedMsgId) {
      // keep active
    }
  }, [lastMsgKey, dismissedMsgId]);

  const suggestions = useMemo(() => {
    if (!lastMessage) return [];
    // 내가 방금 보낸 일반 텍스트 메시지면 스마트 답장 숨김 (단, 투표/정산 테스트 편의를 위해 타인 메시지이거나 특수 카드일 때 노출)
    const isSpecialCard =
      lastMessage.content?.startsWith('[POLL:') ||
      lastMessage.content?.startsWith('[BILL:') ||
      lastMessage.content?.startsWith('[P2P_FILE:') ||
      (lastMessage.type as string) === 'POLL' ||
      (lastMessage.type as string) === 'BILL';

    if (lastMessage.sender === currentUsername && !isSpecialCard) {
      return [];
    }
    return getSmartRepliesForMessage(lastMessage);
  }, [lastMessage, currentUsername]);

  if (!lastMessage || suggestions.length === 0 || dismissedMsgId === lastMsgKey) {
    return null;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        px: 2,
        py: 0.75,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
        overflowX: 'auto',
        '&::-webkit-scrollbar': { height: 0 },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, flexShrink: 0 }}>
        <AutoAwesome sx={{ fontSize: 15, color: '#24A1DE' }} />
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, color: '#24A1DE', fontSize: '0.7rem' }}
        >
          AI 1초 답장
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flex: 1, overflowX: 'auto' }}>
        {suggestions.map((reply, idx) => (
          <Chip
            key={idx}
            label={reply}
            size="small"
            onClick={() => {
              onSelectReply(reply);
              setDismissedMsgId(lastMsgKey);
            }}
            sx={{
              height: 24,
              fontSize: '0.74rem',
              fontWeight: 600,
              cursor: 'pointer',
              bgcolor: 'rgba(36, 161, 222, 0.08)',
              border: '1px solid rgba(36, 161, 222, 0.28)',
              color: 'text.primary',
              transition: 'all 0.15s ease',
              '&:hover': {
                bgcolor: '#24A1DE',
                color: '#fff',
                transform: 'translateY(-1px)',
              },
            }}
          />
        ))}
      </Box>

      <IconButton
        size="small"
        onClick={() => setDismissedMsgId(lastMsgKey)}
        sx={{ p: 0.25, color: 'text.disabled' }}
      >
        <Close sx={{ fontSize: 14 }} />
      </IconButton>
    </Box>
  );
};
