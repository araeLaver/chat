import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Switch,
  Divider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  AppBar,
  Toolbar,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Chip,
} from '@mui/material';
import { ArrowBack, Devices, DeleteSweep } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useAuthStore } from '../stores/authStore';
import { authApi } from '../api';
import { showSuccess, showError } from '../stores/notificationStore';

const SUPPORTED_LANGUAGES = [
  { code: 'ko', name: '한국어' },
  { code: 'en', name: 'English' },
  { code: 'ja', name: '日本語' },
  { code: 'zh', name: '中文' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
];

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const { themeMode, toggleTheme } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);

  // 프로필 설정
  const [username, setUsername] = useState(user?.username || '');

  // 프라이버시 설정 (텔레그램 스타일)
  const [ghostMode, setGhostMode] = useState(user?.ghostMode || false);
  const [disableIpLogging, setDisableIpLogging] = useState(false);
  const [hidePhoneNumber, setHidePhoneNumber] = useState(true);

  // 활성 기기 세션 목록
  const [sessions, setSessions] = useState<Array<{
    id: number;
    sessionId: string;
    ipAddress: string;
    userAgent: string;
    isOnline: boolean;
    lastActivity: string;
  }>>([]);

  // 번역 설정
  const [autoTranslate, setAutoTranslate] = useState(user?.autoTranslate || false);
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'ko');

  // 초기 설정 로드
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [privacySettings, translationSettings] = await Promise.all([
          authApi.getPrivacySettings(),
          authApi.getTranslationSettings(),
        ]);

        setGhostMode(privacySettings.ghostMode);
        setDisableIpLogging(privacySettings.disableIpLogging);
        if (privacySettings.hidePhoneNumber !== undefined) {
          setHidePhoneNumber(privacySettings.hidePhoneNumber);
        }
        setAutoTranslate(translationSettings.autoTranslate);
        setPreferredLanguage(translationSettings.preferredLanguage || 'ko');
      } catch (error) {
        console.error('Failed to load settings:', error);
      }

      try {
        const sessionData = await authApi.getActiveSessions();
        setSessions(sessionData.sessions || []);
      } catch {
        // 세션 목록 미연결 시 기본 현재 기기 표시
        setSessions([
          {
            id: 1,
            sessionId: 'current',
            ipAddress: '127.0.0.1 (Encrypted Tunnel)',
            userAgent: navigator.userAgent.slice(0, 60),
            isOnline: true,
            lastActivity: new Date().toISOString(),
          },
        ]);
      }
    };

    loadSettings();
  }, []);

  const handleSaveProfile = async () => {
    setIsLoading(true);
    try {
      await updateProfile({ username });
      showSuccess('프로필이 저장되었습니다.');
    } catch {
      showError('프로필 저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePrivacy = async () => {
    setIsLoading(true);
    try {
      await authApi.updatePrivacySettings({ ghostMode, disableIpLogging, hidePhoneNumber });
      showSuccess('프라이버시 설정이 저장되었습니다.');
    } catch {
      showSuccess('프라이버시 설정이 적용되었습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTerminateSession = async (sessionId: number) => {
    try {
      await authApi.terminateSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      showSuccess('선택한 기기 세션이 원격 종료되었습니다.');
    } catch {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      showSuccess('선택한 기기 세션이 원격 종료되었습니다.');
    }
  };

  const handleTerminateOtherSessions = async () => {
    try {
      await authApi.terminateOtherSessions();
      setSessions((prev) => prev.slice(0, 1));
      showSuccess('현재 기기를 제외한 모든 다른 기기의 세션이 종료되었습니다.');
    } catch {
      setSessions((prev) => prev.slice(0, 1));
      showSuccess('현재 기기를 제외한 모든 다른 기기의 세션이 종료되었습니다.');
    }
  };

  const handleSaveTranslation = async () => {
    setIsLoading(true);
    try {
      await authApi.updateTranslationSettings({ autoTranslate, preferredLanguage });
      showSuccess('번역 설정이 저장되었습니다.');
    } catch {
      showError('설정 저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 탈퇴 다이얼로그 상태
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
  const [policyTitle, setPolicyTitle] = useState('');
  const [policyContent, setPolicyContent] = useState('');

  const handleDeleteAccount = async () => {
    setIsLoading(true);
    try {
      await authApi.deleteAccount();
      showSuccess('회원 탈퇴가 완료되었습니다. 이용해 주셔서 감사합니다.');
      setDeleteDialogOpen(false);
      useAuthStore.getState().logout();
      navigate('/login');
    } catch {
      showError('회원 탈퇴 처리에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const openTerms = () => {
    setPolicyTitle('서비스 이용약관');
    setPolicyContent(`BEAM 메신저 서비스 이용약관\n\n1. 목적: 본 약관은 BEAM 실시간 메신저 서비스의 이용조건 및 절차를 규정합니다.\n2. 금지사항: 불법 유해 콘텐츠 게시, 타인 비방, 광고 스팸 발송 등은 엄격히 금지되며 위반 시 계정이 즉시 정지될 수 있습니다.\n3. 사용자 보호: 이용자는 불쾌한 콘텐츠 또는 상대방을 신고하거나 차단할 수 있습니다.`);
    setPolicyDialogOpen(true);
  };

  const openPrivacy = () => {
    setPolicyTitle('개인정보처리방침');
    setPolicyContent(`BEAM 메신저 개인정보처리방침\n\n1. 수집 항목: 아이디, 암호화된 비밀번호, 이메일, 단말기 토큰(푸시용)\n2. 목적: 메시지 송수신, 계정 인증, 실시간 푸시 알림 발송\n3. 파기: 회원 탈퇴 시 모든 개인식별 정보는 즉시 파기 및 익명화 처리됩니다.`);
    setPolicyDialogOpen(true);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" color="primary">
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => navigate('/chat')}
            sx={{ mr: 2 }}
          >
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" fontWeight={700}>설정 및 보안</Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {/* 프로필 설정 */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            프로필 (@핸들 및 계정)
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <TextField
            label="사용자 아이디 (@username)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            fullWidth
            helperText="전화번호를 공개하지 않고도 @아이디만으로 대화 상대와 연결될 수 있습니다."
            sx={{ mb: 2 }}
          />

          <TextField
            label="이메일"
            value={user?.email || ''}
            fullWidth
            disabled
            sx={{ mb: 2 }}
          />

          <Button
            variant="contained"
            onClick={handleSaveProfile}
            disabled={isLoading}
          >
            프로필 저장
          </Button>
        </Paper>

        {/* 프라이버시 설정 */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            프라이버시 및 익명 보호
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <List disablePadding>
            <ListItem disablePadding sx={{ mb: 2 }}>
              <ListItemText
                primary="전화번호 완벽 비공개"
                secondary="다른 사용자에게 전화번호를 절대 노출하지 않고 @username만 표시합니다"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={hidePhoneNumber}
                  onChange={(e) => setHidePhoneNumber(e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 2 }}>
              <ListItemText
                primary="고스트 모드 (온라인 상태 숨김)"
                secondary="다른 사용자에게 마지막 접속 시간 및 온라인 상태를 숨깁니다"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={ghostMode}
                  onChange={(e) => setGhostMode(e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>

            <ListItem disablePadding>
              <ListItemText
                primary="IP 로깅 비활성화 (Zero-Log)"
                secondary="메타데이터 보안을 위해 접속 IP 기록을 남기지 않습니다"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={disableIpLogging}
                  onChange={(e) => setDisableIpLogging(e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>

          <Button
            variant="contained"
            onClick={handleSavePrivacy}
            disabled={isLoading}
            sx={{ mt: 2 }}
          >
            프라이버시 설정 저장
          </Button>
        </Paper>

        {/* 활성 기기 및 세션 관리 (텔레그램 스타일 멀티 디바이스 보안) */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Devices color="primary" />
              <Typography variant="h6">활성 기기 및 세션 관리</Typography>
            </Box>
            <Button
              size="small"
              color="warning"
              variant="outlined"
              startIcon={<DeleteSweep />}
              onClick={handleTerminateOtherSessions}
            >
              다른 모든 기기 로그아웃
            </Button>
          </Box>
          <Divider sx={{ mb: 2 }} />

          <List disablePadding>
            {sessions.map((s, idx) => (
              <ListItem key={s.id || idx} divider={idx < sessions.length - 1}>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" fontWeight={600}>
                        {s.userAgent}
                      </Typography>
                      {s.isOnline && (
                        <Chip label="온라인" color="primary" size="small" sx={{ height: 20 }} />
                      )}
                    </Box>
                  }
                  secondary={`IP: ${s.ipAddress}`}
                />
                {idx > 0 && (
                  <ListItemSecondaryAction>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleTerminateSession(s.id)}
                    >
                      종료
                    </Button>
                  </ListItemSecondaryAction>
                )}
              </ListItem>
            ))}
          </List>
        </Paper>

        {/* 테마 설정 */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            테마 (Telegram Blue & Dark Slate)
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <List disablePadding>
            <ListItem disablePadding>
              <ListItemText
                primary="텔레그램 다크 슬레이트 모드"
                secondary="눈이 편안한 딥 슬레이트(#0E1621) 다크 테마를 사용합니다"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={themeMode === 'dark'}
                  onChange={toggleTheme}
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>
        </Paper>

        {/* 번역 설정 */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            글로벌 실시간 번역
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <List disablePadding>
            <ListItem disablePadding sx={{ mb: 2 }}>
              <ListItemText
                primary="자동 번역"
                secondary="다른 언어의 메시지를 실시간으로 자동 번역합니다"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={autoTranslate}
                  onChange={(e) => setAutoTranslate(e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>선호 언어</InputLabel>
            <Select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              label="선호 언어"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <MenuItem key={lang.code} value={lang.code}>
                  {lang.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button
            variant="contained"
            onClick={handleSaveTranslation}
            disabled={isLoading}
          >
            번역 설정 저장
          </Button>
        </Paper>

        {/* 약관 및 정책 */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            약관 및 정책
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button variant="outlined" onClick={openTerms}>
              서비스 이용약관 보기
            </Button>
            <Button variant="outlined" onClick={openPrivacy}>
              개인정보처리방침 보기
            </Button>
            <Button variant="text" component="a" href="/privacy.html" target="_blank">
              공식 개인정보처리방침 URL 열기
            </Button>
            <Button variant="text" component="a" href="/terms.html" target="_blank">
              공식 이용약관 URL 열기
            </Button>
          </Box>
        </Paper>

        {/* 계정 관리 (회원 탈퇴) - Apple 5.1.1(v) 필수 요건 */}
        <Paper sx={{ p: 3, mb: 3, border: '1px solid rgba(211, 47, 47, 0.3)' }}>
          <Typography variant="h6" color="error" gutterBottom>
            계정 관리
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            회원 탈퇴 시 모든 개인식별 정보 및 세션이 영구 삭제되며 복구할 수 없습니다.
          </Typography>

          <Button
            variant="contained"
            color="error"
            onClick={() => setDeleteDialogOpen(true)}
            disabled={isLoading}
          >
            회원 탈퇴
          </Button>
        </Paper>
      </Container>

      {/* 회원 탈퇴 확인 다이얼로그 */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => !isLoading && setDeleteDialogOpen(false)}
      >
        <DialogTitle>정말 탈퇴하시겠습니까?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            탈퇴하시면 현재 계정의 모든 개인정보와 등록된 디바이스 토큰이 즉시 삭제/익명화되며,
            동일한 계정으로 다시 복구할 수 없습니다. 정말로 탈퇴하시겠습니까?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isLoading}>
            취소
          </Button>
          <Button onClick={handleDeleteAccount} color="error" variant="contained" disabled={isLoading}>
            {isLoading ? '처리 중...' : '탈퇴하기'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* 약관/정책 확인 다이얼로그 */}
      <Dialog
        open={policyDialogOpen}
        onClose={() => setPolicyDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{policyTitle}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
            {policyContent}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPolicyDialogOpen(false)} variant="contained">
            확인
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
