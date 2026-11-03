import {
  Box,
  Typography,
  IconButton,
  Badge,
  keyframes,
} from '@mui/material';
import {
  MoreVert,
  Info,
  Circle,
  Bolt,
  Call,
  Videocam,
  QrCode2,
  Search,
  Star,
  VisibilityOff,
  CameraAlt,
  CloudDone,
  AlternateEmail,
  NightsStay,
  FolderSpecial,
  Alarm,
  Keyboard,
} from '@mui/icons-material';
import { Button } from '@mui/material';
import type { TypingIndicator } from '../../types';

// 타이핑 점 애니메이션
const bounce = keyframes`
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-4px);
    opacity: 1;
  }
`;

function TypingDots() {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        ml: 0.5,
      }}
    >
      {[0, 1, 2].map((index) => (
        <Box
          key={index}
          component="span"
          sx={{
            width: 5,
            height: 5,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            display: 'inline-block',
            animation: `${bounce} 1.4s ease-in-out infinite`,
            animationDelay: `${index * 0.16}s`,
          }}
        />
      ))}
    </Box>
  );
}

interface ChatRoomHeaderProps {
  title: string;
  subtitle?: string;
  isOnline?: boolean;
  typingUsers?: TypingIndicator[];
  onInfoClick?: () => void;
  onMoreClick?: () => void;
  onCatchUpClick?: () => void;
  onImportChatClick?: () => void;
  onAiDigestClick?: () => void;
  onVoiceCallClick?: () => void;
  onVideoCallClick?: () => void;
  onInviteClick?: () => void;
  onSearchClick?: () => void;
  onStarredVaultClick?: () => void;
  isPrivacyMode?: boolean;
  onTogglePrivacyMode?: () => void;
  onSnapshotClick?: () => void;
  onCloudDrawerClick?: () => void;
  onMentionCenterClick?: () => void;
  mentionActionCount?: number;
  isFocusMode?: boolean;
  onFocusModeClick?: () => void;
  onRoomVaultClick?: () => void;
  onRemindersClick?: () => void;
  reminderCount?: number;
  onShortcutHubClick?: () => void;
}

export function ChatRoomHeader({
  title,
  subtitle,
  isOnline,
  typingUsers = [],
  onInfoClick,
  onMoreClick,
  onCatchUpClick,
  onImportChatClick,
  onAiDigestClick,
  onVoiceCallClick,
  onVideoCallClick,
  onInviteClick,
  onSearchClick,
  onStarredVaultClick,
  isPrivacyMode,
  onTogglePrivacyMode,
  onSnapshotClick,
  onCloudDrawerClick,
  onMentionCenterClick,
  mentionActionCount = 0,
  isFocusMode,
  onFocusModeClick,
  onRoomVaultClick,
  onRemindersClick,
  reminderCount = 0,
  onShortcutHubClick,
}: ChatRoomHeaderProps) {
  const typingUserName = typingUsers.length > 0
    ? typingUsers.length === 1
      ? typingUsers[0].username
      : `${typingUsers.length}명`
    : null;

  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <Box sx={{ flex: 1 }}>
        <Box display="flex" alignItems="center" gap={1}>
          <Typography variant="subtitle1" fontWeight="bold">
            {title}
          </Typography>
          {isOnline !== undefined && (
            <Circle
              sx={{
                fontSize: 8,
                color: isOnline ? 'success.main' : 'text.disabled',
              }}
            />
          )}
        </Box>
        {typingUserName ? (
          <Typography
            variant="caption"
            color="primary"
            sx={{
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {typingUserName}님이 입력 중
            <TypingDots />
          </Typography>
        ) : subtitle ? (
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      {/* 카카오톡 대화 1초 가져오기 버튼 */}
      {onImportChatClick && (
        <Button
          size="small"
          variant="outlined"
          color="secondary"
          onClick={onImportChatClick}
          sx={{
            borderRadius: 5,
            px: 1.3,
            py: 0.3,
            fontSize: '0.75rem',
            fontWeight: 'bold',
            textTransform: 'none',
            bgcolor: 'rgba(254, 229, 0, 0.08)',
            color: '#FEE500',
            border: '1px solid rgba(254, 229, 0, 0.4)',
            '&:hover': {
              bgcolor: 'rgba(254, 229, 0, 0.2)',
            },
          }}
        >
          📥 카톡 불러오기
        </Button>
      )}

      {/* AI 3줄 요약 & 액션 버튼 */}
      {onAiDigestClick && (
        <Button
          size="small"
          variant="outlined"
          onClick={onAiDigestClick}
          sx={{
            borderRadius: 5,
            px: 1.3,
            py: 0.3,
            fontSize: '0.78rem',
            fontWeight: 'bold',
            textTransform: 'none',
            bgcolor: 'rgba(168, 85, 247, 0.1)',
            color: '#c084fc',
            border: '1px solid rgba(168, 85, 247, 0.4)',
            '&:hover': {
              bgcolor: 'rgba(168, 85, 247, 0.25)',
            },
          }}
        >
          ✨ AI 3줄 요약
        </Button>
      )}

      {/* 3초 AI 캐치업 버튼 */}
      {onCatchUpClick && (
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<Bolt sx={{ color: '#FFD700' }} />}
          onClick={onCatchUpClick}
          sx={{
            borderRadius: 5,
            px: 1.5,
            py: 0.3,
            fontSize: '0.78rem',
            fontWeight: 'bold',
            textTransform: 'none',
            bgcolor: 'rgba(36, 161, 222, 0.08)',
            border: '1px solid rgba(36, 161, 222, 0.35)',
            '&:hover': {
              bgcolor: 'rgba(36, 161, 222, 0.2)',
            },
          }}
        >
          3초 캐치업
        </Button>
      )}

      {/* 실시간 음성/영상 통화 버튼 */}
      {onVoiceCallClick && (
        <IconButton
          size="small"
          onClick={onVoiceCallClick}
          title="보이스 라이브 (음성통화)"
          sx={{ color: '#24A1DE', bgcolor: 'rgba(36, 161, 222, 0.1)', '&:hover': { bgcolor: 'rgba(36, 161, 222, 0.25)' } }}
        >
          <Call fontSize="small" />
        </IconButton>
      )}
      {onVideoCallClick && (
        <IconButton
          size="small"
          onClick={onVideoCallClick}
          title="페이스 라이브 (영상통화)"
          sx={{ color: '#00C49F', bgcolor: 'rgba(0, 196, 159, 0.1)', '&:hover': { bgcolor: 'rgba(0, 196, 159, 0.25)' } }}
        >
          <Videocam fontSize="small" />
        </IconButton>
      )}

      {/* 1초 초대 QR / 딥링크 버튼 */}
      {onInviteClick && (
        <IconButton
          size="small"
          onClick={onInviteClick}
          title="1초 초대 QR & 링크"
          sx={{ color: '#FEE500', bgcolor: 'rgba(254, 229, 0, 0.1)', '&:hover': { bgcolor: 'rgba(254, 229, 0, 0.25)' } }}
        >
          <QrCode2 fontSize="small" />
        </IconButton>
      )}

      {/* 1초 안심 대화 캡처 & 자동 모자이크 버튼 */}
      {onSnapshotClick && (
        <IconButton
          size="small"
          onClick={onSnapshotClick}
          title="1초 안심 대화 캡처 & 개인정보 자동 모자이크"
          sx={{ color: '#38BDF8', bgcolor: 'rgba(56, 189, 248, 0.12)', '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' } }}
        >
          <CameraAlt fontSize="small" />
        </IconButton>
      )}

      {/* 프라이버시 실드 (쇼울더 서핑 방지 블러 모드 - Alt+B) */}
      {onTogglePrivacyMode && (
        <IconButton
          size="small"
          onClick={onTogglePrivacyMode}
          title="프라이버시 실드 (주변 시선 차단 블러 모드 - Alt+B)"
          sx={{
            color: isPrivacyMode ? '#fff' : '#10B981',
            bgcolor: isPrivacyMode ? '#10B981' : 'rgba(16, 185, 129, 0.12)',
            '&:hover': { bgcolor: isPrivacyMode ? '#059669' : 'rgba(16, 185, 129, 0.25)' },
          }}
        >
          <VisibilityOff fontSize="small" />
        </IconButton>
      )}

      {/* 스마트 딥포커스 & 부재중 자동 응답기 버튼 (Alt+D) */}
      {onFocusModeClick && (
        <IconButton
          size="small"
          onClick={onFocusModeClick}
          title="스마트 딥포커스 & 부재중 자동 응답기 (Alt+D)"
          sx={{
            color: isFocusMode ? '#fff' : '#A78BFA',
            bgcolor: isFocusMode ? '#6D28D9' : 'rgba(167, 139, 250, 0.14)',
            '&:hover': { bgcolor: isFocusMode ? '#5B21B6' : 'rgba(167, 139, 250, 0.28)' },
          }}
        >
          <NightsStay fontSize="small" />
        </IconButton>
      )}

      {/* 스마트 @멘션 & 미결 액션 인박스 버튼 */}
      {onMentionCenterClick && (
        <IconButton
          size="small"
          onClick={onMentionCenterClick}
          title="스마트 @멘션 & 미결 액션 인박스 (나를 호출한 메시지 / 투표 / 정산)"
          sx={{ color: '#F43F5E', bgcolor: 'rgba(244, 63, 94, 0.12)', '&:hover': { bgcolor: 'rgba(244, 63, 94, 0.25)' } }}
        >
          <Badge
            badgeContent={mentionActionCount}
            color="error"
            max={99}
            sx={{ '& .MuiBadge-badge': { fontSize: '0.62rem', height: 15, minWidth: 15 } }}
          >
            <AlternateEmail fontSize="small" />
          </Badge>
        </IconButton>
      )}

      {/* 1초 나만의 클라우드 서랍 (나와의 채팅 - Alt+M) */}
      {onCloudDrawerClick && (
        <IconButton
          size="small"
          onClick={onCloudDrawerClick}
          title="나만의 클라우드 서랍 (나와의 채팅 1초 퀵 메모 & 공유 - Alt+M)"
          sx={{ color: '#0EA5E9', bgcolor: 'rgba(14, 165, 233, 0.12)', '&:hover': { bgcolor: 'rgba(14, 165, 233, 0.25)' } }}
        >
          <CloudDone fontSize="small" />
        </IconButton>
      )}

      {/* 무료 무제한 방 서랍 & 1초 회의록/백업 익스포터 (Alt+G) */}
      {onRoomVaultClick && (
        <IconButton
          size="small"
          onClick={onRoomVaultClick}
          title="무료 무제한 방 서랍 (사진/파일/링크/코드 모아보기 & 마크다운 백업 - Alt+G)"
          sx={{ color: '#F97316', bgcolor: 'rgba(249, 115, 22, 0.12)', '&:hover': { bgcolor: 'rgba(249, 115, 22, 0.25)' } }}
        >
          <FolderSpecial fontSize="small" />
        </IconButton>
      )}

      {/* 나만의 별표 메시지 & 메모 금고 버튼 */}
      {onStarredVaultClick && (
        <IconButton
          size="small"
          onClick={onStarredVaultClick}
          title="나만의 별표 메시지 & 메모 금고"
          sx={{ color: '#F59E0B', bgcolor: 'rgba(245, 158, 11, 0.12)', '&:hover': { bgcolor: 'rgba(245, 158, 11, 0.25)' } }}
        >
          <Star fontSize="small" />
        </IconButton>
      )}

      {/* 스마트 스누즈 리마인더 센터 (Alt+R) */}
      {onRemindersClick && (
        <IconButton
          size="small"
          onClick={onRemindersClick}
          title="스마트 메시지 스누즈 & 리마인더 센터 (Alt+R)"
          sx={{ color: '#0284C7', bgcolor: 'rgba(2, 132, 199, 0.12)', '&:hover': { bgcolor: 'rgba(2, 132, 199, 0.25)' } }}
        >
          <Badge
            badgeContent={reminderCount}
            color="warning"
            max={99}
            sx={{ '& .MuiBadge-badge': { fontSize: '0.62rem', height: 15, minWidth: 15 } }}
          >
            <Alarm fontSize="small" />
          </Badge>
        </IconButton>
      )}

      {/* 파워유저 단축키 & 킬러 기능 허브 (Alt+/) */}
      {onShortcutHubClick && (
        <IconButton
          size="small"
          onClick={onShortcutHubClick}
          title="파워유저 단축키 & 킬러 기능 커맨드 허브 (Alt+/)"
          sx={{ color: '#94A3B8', bgcolor: 'rgba(148, 163, 184, 0.12)', '&:hover': { bgcolor: 'rgba(148, 163, 184, 0.25)' } }}
        >
          <Keyboard fontSize="small" />
        </IconButton>
      )}

      {/* 옴니 통합 검색 (Cmd+K) 버튼 */}
      {onSearchClick && (
        <IconButton
          size="small"
          onClick={onSearchClick}
          title="통합 메시지 검색 (Cmd+K)"
          sx={{ color: '#E0E0E0', bgcolor: 'rgba(255, 255, 255, 0.08)', '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.2)' } }}
        >
          <Search fontSize="small" />
        </IconButton>
      )}

      <IconButton size="small" onClick={onInfoClick}>
        <Info />
      </IconButton>
      <IconButton size="small" onClick={onMoreClick}>
        <MoreVert />
      </IconButton>
    </Box>
  );
}
