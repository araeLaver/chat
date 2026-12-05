import {
  Box,
  Typography,
  IconButton,
  Badge,
  Button,
  keyframes,
} from '@mui/material';
import {
  Circle,
  Bolt,
  Call,
  Videocam,
  VisibilityOff,
  AlternateEmail,
  Alarm,
  Devices,
  AutoAwesome,
} from '@mui/icons-material';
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
  onCatchUpClick?: () => void;
  onVoiceCallClick?: () => void;
  onVideoCallClick?: () => void;
  isPrivacyMode?: boolean;
  onTogglePrivacyMode?: () => void;
  onMentionCenterClick?: () => void;
  mentionActionCount?: number;
  onRemindersClick?: () => void;
  reminderCount?: number;
  onHandoffClick?: () => void;
  onSuperDockClick?: () => void;
  isFocusMode?: boolean;
}

export function ChatRoomHeader({
  title,
  subtitle,
  isOnline,
  typingUsers = [],
  onCatchUpClick,
  onVoiceCallClick,
  onVideoCallClick,
  isPrivacyMode,
  onTogglePrivacyMode,
  onMentionCenterClick,
  mentionActionCount = 0,
  onRemindersClick,
  reminderCount = 0,
  onHandoffClick,
  onSuperDockClick,
  isFocusMode,
}: ChatRoomHeaderProps) {
  const typingUserName =
    typingUsers.length > 0
      ? typingUsers.length === 1
        ? typingUsers[0].username
        : `${typingUsers.length}명`
      : null;

  return (
    <Box
      sx={{
        px: { xs: 1.5, sm: 2 },
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        alignItems: 'center',
        gap: 0.85,
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* 방 제목 & 상태 */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box display="flex" alignItems="center" gap={0.75}>
          <Typography variant="subtitle1" fontWeight={800} noWrap>
            {title}
          </Typography>
          {isOnline !== undefined && (
            <Circle
              sx={{
                fontSize: 8,
                color: isOnline ? 'success.main' : 'text.disabled',
                flexShrink: 0,
              }}
            />
          )}
          {isFocusMode && (
            <Typography
              variant="caption"
              sx={{
                px: 0.75,
                py: 0.1,
                borderRadius: 1,
                bgcolor: 'rgba(139, 92, 246, 0.2)',
                color: '#A78BFA',
                fontWeight: 800,
                fontSize: '0.64rem',
                flexShrink: 0,
              }}
            >
              🌙 집중
            </Typography>
          )}
        </Box>
        {typingUserName ? (
          <Typography
            variant="caption"
            color="primary"
            sx={{ display: 'flex', alignItems: 'center' }}
          >
            {typingUserName}님이 입력 중
            <TypingDots />
          </Typography>
        ) : subtitle ? (
          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      {/* 3초 AI 캐치업 */}
      {onCatchUpClick && (
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<Bolt sx={{ color: '#FBBF24' }} />}
          onClick={onCatchUpClick}
          sx={{
            borderRadius: 5,
            px: { xs: 1, sm: 1.4 },
            py: 0.35,
            fontSize: '0.74rem',
            fontWeight: 800,
            textTransform: 'none',
            whiteSpace: 'nowrap',
            bgcolor: 'rgba(36, 161, 222, 0.08)',
            border: '1px solid rgba(36, 161, 222, 0.35)',
            '&:hover': { bgcolor: 'rgba(36, 161, 222, 0.2)' },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            3초 캐치업
          </Box>
          <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
            캐치업
          </Box>
        </Button>
      )}

      {/* 데스크톱 빠른 통화 & 앱↔웹 이어가기 */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.6 }}>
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
        {onHandoffClick && (
          <IconButton
            size="small"
            onClick={onHandoffClick}
            title="BEAM 앱 ↔ 웹 0.1초 기기 이어가기 (QR 핸드오프)"
            sx={{ color: '#38BDF8', bgcolor: 'rgba(56, 189, 248, 0.12)', '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' } }}
          >
            <Devices fontSize="small" />
          </IconButton>
        )}
        {onMentionCenterClick && (
          <IconButton
            size="small"
            onClick={onMentionCenterClick}
            title="스마트 @멘션 & 미결 액션 인박스"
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
        {onRemindersClick && (
          <IconButton
            size="small"
            onClick={onRemindersClick}
            title="스마트 스누즈 리마인더 센터 (Alt+R)"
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
      </Box>

      {/* 프라이버시 실드 (항상 접근 가능 - Alt+B) */}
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

      {/* BEAM 슈퍼 도구함 (App & Web 통합 런처) */}
      {onSuperDockClick && (
        <Button
          size="small"
          variant="contained"
          startIcon={<AutoAwesome sx={{ fontSize: '15px !important' }} />}
          onClick={onSuperDockClick}
          sx={{
            borderRadius: 5,
            px: { xs: 1.2, sm: 1.5 },
            py: 0.4,
            fontSize: '0.74rem',
            fontWeight: 800,
            textTransform: 'none',
            whiteSpace: 'nowrap',
            background: 'linear-gradient(135deg, #0284C7 0%, #7C3AED 100%)',
            boxShadow: '0 2px 10px rgba(124, 58, 237, 0.35)',
            '&:hover': {
              background: 'linear-gradient(135deg, #0369A1 0%, #6D28D9 100%)',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            BEAM 도구함
          </Box>
          <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
            도구함
          </Box>
        </Button>
      )}
    </Box>
  );
}
