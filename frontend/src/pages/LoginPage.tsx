import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Link,
  Divider,
  Tab,
  Tabs,
  InputAdornment,
  IconButton,
  Alert,
  Chip,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  PersonOutline,
  Bolt,
  AutoAwesome,
  Devices,
  Shield,
  CloudUpload,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useAuthStore } from '../stores/authStore';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div hidden={value !== index}>
      {value === index && <Box pt={2.5}>{children}</Box>}
    </div>
  );
}

export function LoginPage() {
  const [tab, setTab] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const { login, registerAnonymous, isLoading } = useAuth();
  const { error, clearError } = useAuthStore();

  // 이메일 로그인 폼
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 익명 로그인 폼
  const [anonUsername, setAnonUsername] = useState('');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    await login({ email, password });
  };

  const handleAnonymousLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    await registerAnonymous({ username: anonUsername });
  };

  const handleOneClickTry = async () => {
    clearError();
    const randomTag = Math.floor(100 + Math.random() * 900);
    await registerAnonymous({ username: `BEAM_${randomTag}` });
  };

  const differentiators = [
    {
      icon: <Devices sx={{ fontSize: 18, color: '#38BDF8' }} />,
      title: '앱 ↔ 웹 0.1초 무설치 이어가기',
      desc: '카톡 PC 인증 없이 QR 하나로 폰과 PC를 즉시 넘나듭니다',
    },
    {
      icon: <CloudUpload sx={{ fontSize: 18, color: '#34D399' }} />,
      title: '10GB+ P2P 무제한 파일 빔 & 무료 방 서랍',
      desc: '용량 제한·만료 기간·유료 톡서랍 구독료가 영원히 0원입니다',
    },
    {
      icon: <AutoAwesome sx={{ fontSize: 18, color: '#C084FC' }} />,
      title: 'AI 3초 캐치업 & 1초 약속·투표·N빵·체크리스트',
      desc: '말풍선 안에서 바로 실행되는 차세대 라이브 액션 공간',
    },
    {
      icon: <Shield sx={{ fontSize: 18, color: '#F59E0B' }} />,
      title: '시선 차단 프라이버시 실드 & 개인정보 자동 모자이크',
      desc: 'Alt+B 블러 보호와 1회 열람 5초 자동 폭파로 완벽한 프라이버시',
    },
  ];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background:
          'radial-gradient(circle at 12% 18%, rgba(14, 165, 233, 0.24), transparent 42%), radial-gradient(circle at 88% 82%, rgba(124, 58, 237, 0.26), transparent 44%), linear-gradient(160deg, #050814 0%, #0B1221 55%, #0F172A 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' },
            gap: { xs: 3, md: 5 },
            alignItems: 'center',
          }}
        >
          {/* 좌측: BEAM 차세대 앱·웹 브랜드 히어로 */}
          <Box sx={{ color: '#F8FAFC', px: { xs: 1, md: 2 } }}>
            <Chip
              icon={<AutoAwesome sx={{ fontSize: '14px !important', color: '#38BDF8 !important' }} />}
              label="NEXT-GEN APP & WEB MESSENGER"
              size="small"
              sx={{
                mb: 2,
                fontWeight: 800,
                fontSize: '0.7rem',
                letterSpacing: '0.05em',
                bgcolor: 'rgba(56, 189, 248, 0.14)',
                color: '#38BDF8',
                border: '1px solid rgba(56, 189, 248, 0.3)',
              }}
            />

            <Typography
              variant="h3"
              fontWeight={900}
              sx={{
                fontSize: { xs: '2rem', md: '2.75rem' },
                lineHeight: 1.18,
                mb: 1.75,
                background: 'linear-gradient(135deg, #FFFFFF 0%, #BAE6FD 55%, #C4B5FD 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              대화를 넘어 실행까지,
              <br />
              초연결 앱·웹 메신저 BEAM
            </Typography>

            <Typography
              variant="body1"
              sx={{ color: '#94A3B8', mb: 3.5, fontSize: { xs: '0.92rem', md: '1.02rem' }, lineHeight: 1.65 }}
            >
              카카오톡의 무거움과 텔레그램의 불편함을 모두 지웠습니다.
              <br />
              설치 없이 웹에서 1초 만에 시작하고, 모바일 앱과 실시간으로 이어집니다.
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {differentiators.map((item) => (
                <Box
                  key={item.title}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.5,
                    p: 1.5,
                    borderRadius: 2.5,
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: 'rgba(255, 255, 255, 0.06)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      mt: 0.2,
                    }}
                  >
                    {item.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#F8FAFC' }}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                      {item.desc}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          {/* 우측: 글래스모피즘 로그인 & 1초 체험 카드 */}
          <Paper
            elevation={12}
            sx={{
              p: { xs: 3, sm: 4 },
              borderRadius: 4,
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              color: '#F8FAFC',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* 로고 & 1초 체험 버튼 */}
            <Box display="flex" flexDirection="column" alignItems="center" mb={2.5}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, #0284C7 0%, #7C3AED 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 1.25,
                  boxShadow: '0 6px 20px rgba(124, 58, 237, 0.45)',
                }}
              >
                <Bolt sx={{ fontSize: 30, color: '#fff' }} />
              </Box>
              <Typography variant="h5" fontWeight={900} sx={{ letterSpacing: '0.04em' }}>
                BEAM 시작하기
              </Typography>
              <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                Web PWA • iOS • Android 실시간 통합 계정
              </Typography>
            </Box>

            {/* 1초 무설치 즉시 체험하기 */}
            <Button
              fullWidth
              variant="contained"
              size="large"
              startIcon={<Bolt />}
              disabled={isLoading}
              onClick={handleOneClickTry}
              sx={{
                mb: 2.5,
                py: 1.35,
                borderRadius: 2.5,
                fontWeight: 900,
                fontSize: '0.9rem',
                textTransform: 'none',
                background: 'linear-gradient(135deg, #0284C7 0%, #7C3AED 100%)',
                boxShadow: '0 6px 20px rgba(2, 132, 199, 0.35)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #0369A1 0%, #6D28D9 100%)',
                },
              }}
            >
              ⚡ 회원가입 없이 1초 만에 바로 체험하기
            </Button>

            {/* 에러 메시지 */}
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={clearError}>
                {error}
              </Alert>
            )}

            {/* 탭 */}
            <Tabs
              value={tab}
              onChange={(_, newValue) => {
                setTab(newValue);
                clearError();
              }}
              variant="fullWidth"
              sx={{
                mb: 0.5,
                '& .MuiTab-root': { color: '#94A3B8', fontWeight: 700 },
                '& .Mui-selected': { color: '#38BDF8 !important' },
                '& .MuiTabs-indicator': { bgcolor: '#38BDF8' },
              }}
            >
              <Tab label="이메일 로그인" />
              <Tab label="익명 닉네임 입장" icon={<PersonOutline fontSize="small" />} iconPosition="start" />
            </Tabs>

            {/* 이메일 로그인 */}
            <TabPanel value={tab} index={0}>
              <Box component="form" onSubmit={handleEmailLogin}>
                <TextField
                  fullWidth
                  label="이메일"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  margin="dense"
                  required
                  autoComplete="email"
                  sx={{
                    '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,0.04)' },
                    '& .MuiInputLabel-root': { color: '#94A3B8' },
                  }}
                />
                <TextField
                  fullWidth
                  label="비밀번호"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  margin="dense"
                  required
                  autoComplete="current-password"
                  sx={{
                    '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,0.04)' },
                    '& .MuiInputLabel-root': { color: '#94A3B8' },
                  }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          sx={{ color: '#94A3B8' }}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <Button
                  type="submit"
                  fullWidth
                  variant="outlined"
                  size="large"
                  disabled={isLoading}
                  sx={{
                    mt: 2.5,
                    mb: 1,
                    borderRadius: 2.5,
                    fontWeight: 800,
                    color: '#38BDF8',
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    '&:hover': { borderColor: '#38BDF8', bgcolor: 'rgba(56, 189, 248, 0.1)' },
                  }}
                >
                  {isLoading ? '로그인 중...' : '이메일로 로그인'}
                </Button>
              </Box>
            </TabPanel>

            {/* 익명 로그인 */}
            <TabPanel value={tab} index={1}>
              <Box component="form" onSubmit={handleAnonymousLogin}>
                <TextField
                  fullWidth
                  label="원하는 닉네임"
                  value={anonUsername}
                  onChange={(e) => setAnonUsername(e.target.value)}
                  margin="dense"
                  required
                  placeholder="예: 홍길동, 개발자A"
                  sx={{
                    '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,0.04)' },
                    '& .MuiInputLabel-root': { color: '#94A3B8' },
                  }}
                />
                <Button
                  type="submit"
                  fullWidth
                  variant="outlined"
                  size="large"
                  disabled={isLoading}
                  sx={{
                    mt: 2.5,
                    mb: 1,
                    borderRadius: 2.5,
                    fontWeight: 800,
                    color: '#34D399',
                    borderColor: 'rgba(52, 211, 153, 0.45)',
                    '&:hover': { borderColor: '#34D399', bgcolor: 'rgba(52, 211, 153, 0.1)' },
                  }}
                >
                  {isLoading ? '입장 중...' : '닉네임으로 바로 시작하기'}
                </Button>
              </Box>
            </TabPanel>

            <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.1)' }}>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                또는
              </Typography>
            </Divider>

            <Typography variant="body2" textAlign="center" sx={{ color: '#94A3B8' }}>
              정식 계정을 만드시겠어요?{' '}
              <Link component={RouterLink} to="/register" fontWeight="bold" sx={{ color: '#38BDF8' }}>
                회원가입
              </Link>
            </Typography>
          </Paper>
        </Box>
      </Container>
    </Box>
  );
}
