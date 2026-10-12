import { useEffect, useRef, useState, useMemo } from 'react';
import { Box, Typography, Divider, Chip } from '@mui/material';
import {
  Link as LinkIcon,
  InsertDriveFile,
  Image as ImageIcon,
  Bolt,
  AllInclusive,
} from '@mui/icons-material';
import { MessageItem } from './MessageItem';
import type { ChatMessage } from '../../types';
import { format, isToday, isYesterday, isSameDay, differenceInMinutes } from 'date-fns';
import { ko } from 'date-fns/locale';

interface MessageListProps {
  messages: ChatMessage[];
  roomId: string;
}

interface MessageGroupInfo {
  showAvatar: boolean;
  showSenderName: boolean;
  showTime: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
}

function formatDateDivider(date: Date): string {
  if (isToday(date)) {
    return '오늘';
  }
  if (isYesterday(date)) {
    return '어제';
  }
  return format(date, 'yyyy년 M월 d일 (E)', { locale: ko });
}

function getMessageGroupInfo(
  messages: ChatMessage[],
  index: number
): MessageGroupInfo {
  const message = messages[index];
  const prevMessage = index > 0 ? messages[index - 1] : null;
  const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;

  const messageDate = new Date(message.timestamp);
  const prevDate = prevMessage ? new Date(prevMessage.timestamp) : null;
  const nextDate = nextMessage ? new Date(nextMessage.timestamp) : null;

  // Check if same sender and within 1 minute
  const isSameSenderAsPrev =
    prevMessage &&
    prevMessage.sender === message.sender &&
    prevMessage.type !== 'system' &&
    message.type !== 'system' &&
    prevDate &&
    differenceInMinutes(messageDate, prevDate) < 1;

  const isSameSenderAsNext =
    nextMessage &&
    nextMessage.sender === message.sender &&
    nextMessage.type !== 'system' &&
    message.type !== 'system' &&
    nextDate &&
    differenceInMinutes(nextDate, messageDate) < 1;

  const isFirstInGroup = !isSameSenderAsPrev;
  const isLastInGroup = !isSameSenderAsNext;

  return {
    showAvatar: isFirstInGroup,
    showSenderName: isFirstInGroup,
    showTime: isLastInGroup,
    isFirstInGroup,
    isLastInGroup,
  };
}

export function MessageList({ messages }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [filterTag, setFilterTag] = useState<'ALL' | 'LINK' | 'IMAGE' | 'FILE' | 'SMART'>('ALL');

  // 스마트 태그별 필터링
  const filteredMessages = useMemo(() => {
    if (filterTag === 'ALL') return messages;

    return messages.filter((msg) => {
      if (filterTag === 'LINK') {
        return Boolean(msg.content?.match(/https?:\/\/[^\s]+/i));
      }
      if (filterTag === 'IMAGE') {
        return msg.type === 'image' || Boolean(msg.mimeType?.startsWith('image/'));
      }
      if (filterTag === 'FILE') {
        return msg.type === 'file' || (Boolean(msg.fileUrl) && !msg.mimeType?.startsWith('image/'));
      }
      if (filterTag === 'SMART') {
        const text = msg.content || '';
        return Boolean(
          text.match(/(국민|신한|우리|하나|농협|카카오|토스|은행|\d{3,6}-\d+)/) ||
          text.match(/(내일|오늘|모레|시\s*\d*분?|월\s*\d*일)/) ||
          text.match(/(역|\d+번\s*출구|스타벅스|카페|식당|로|길)/)
        );
      }
      return true;
    });
  }, [messages, filterTag]);

  // 새 메시지가 오면 스크롤
  useEffect(() => {
    if (bottomRef.current && filterTag === 'ALL') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, filterTag]);

  // 날짜별 그룹화
  let lastDate: Date | null = null;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 스마트 필터 바 (텔레그램 클라우드 보관함 & 단톡방 태그 필터) */}
      <Box
        sx={{
          px: 1.5,
          py: 0.75,
          display: 'flex',
          gap: 0.75,
          overflowX: 'auto',
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          '&::-webkit-scrollbar': { height: 4 },
        }}
      >
        <Chip
          icon={<AllInclusive fontSize="small" />}
          label="전체"
          size="small"
          clickable
          color={filterTag === 'ALL' ? 'primary' : 'default'}
          variant={filterTag === 'ALL' ? 'filled' : 'outlined'}
          onClick={() => setFilterTag('ALL')}
          sx={{ height: 26, fontSize: '0.74rem' }}
        />
        <Chip
          icon={<LinkIcon fontSize="small" />}
          label="🔗 링크"
          size="small"
          clickable
          color={filterTag === 'LINK' ? 'primary' : 'default'}
          variant={filterTag === 'LINK' ? 'filled' : 'outlined'}
          onClick={() => setFilterTag('LINK')}
          sx={{ height: 26, fontSize: '0.74rem' }}
        />
        <Chip
          icon={<ImageIcon fontSize="small" />}
          label="📸 사진"
          size="small"
          clickable
          color={filterTag === 'IMAGE' ? 'primary' : 'default'}
          variant={filterTag === 'IMAGE' ? 'filled' : 'outlined'}
          onClick={() => setFilterTag('IMAGE')}
          sx={{ height: 26, fontSize: '0.74rem' }}
        />
        <Chip
          icon={<InsertDriveFile fontSize="small" />}
          label="📁 파일"
          size="small"
          clickable
          color={filterTag === 'FILE' ? 'primary' : 'default'}
          variant={filterTag === 'FILE' ? 'filled' : 'outlined'}
          onClick={() => setFilterTag('FILE')}
          sx={{ height: 26, fontSize: '0.74rem' }}
        />
        <Chip
          icon={<Bolt fontSize="small" sx={{ color: '#FFD700' }} />}
          label="⚡ 스마트(계좌/일정/장소)"
          size="small"
          clickable
          color={filterTag === 'SMART' ? 'primary' : 'default'}
          variant={filterTag === 'SMART' ? 'filled' : 'outlined'}
          onClick={() => setFilterTag('SMART')}
          sx={{ height: 26, fontSize: '0.74rem' }}
        />
      </Box>

      {/* 메시지 리스트 본체 */}
      {filteredMessages.length === 0 ? (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {filterTag === 'ALL'
              ? '메시지가 없습니다. 첫 번째 메시지를 보내보세요!'
              : '선택한 태그 조건에 해당하는 메시지가 없습니다.'}
          </Typography>
        </Box>
      ) : (
        <Box
          ref={containerRef}
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
          }}
        >
          {filteredMessages.map((message, index) => {
            const messageDate = new Date(message.timestamp);
            const showDateDivider = !lastDate || !isSameDay(messageDate, lastDate);
            lastDate = messageDate;

            const groupInfo = getMessageGroupInfo(filteredMessages, index);

            return (
              <Box key={message.id || index}>
                {showDateDivider && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      my: 2,
                    }}
                  >
                    <Divider sx={{ flex: 1 }} />
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mx: 2 }}
                    >
                      {formatDateDivider(messageDate)}
                    </Typography>
                    <Divider sx={{ flex: 1 }} />
                  </Box>
                )}
                <MessageItem
                  message={message}
                  showAvatar={groupInfo.showAvatar}
                  showSenderName={groupInfo.showSenderName}
                  showTime={groupInfo.showTime}
                  isFirstInGroup={groupInfo.isFirstInGroup}
                  isLastInGroup={groupInfo.isLastInGroup}
                />
              </Box>
            );
          })}
          <div ref={bottomRef} />
        </Box>
      )}
    </Box>
  );
}
