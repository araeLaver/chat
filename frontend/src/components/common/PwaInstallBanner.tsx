import React, { useEffect, useState } from 'react';
import { Box, Button, Typography, IconButton, Paper } from '@mui/material';
import { GetApp, Close } from '@mui/icons-material';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // 이미 설치된 PWA(standalone)인 경우 배너 미노출
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsVisible(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!isVisible) return null;

  return (
    <Paper
      elevation={4}
      sx={{
        position: 'fixed',
        bottom: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        maxWidth: 460,
        width: 'calc(100% - 32px)',
        bgcolor: '#24A1DE',
        color: '#FFFFFF',
        p: 1.5,
        borderRadius: 3,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 8px 32px rgba(36, 161, 222, 0.4)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <GetApp sx={{ fontSize: 28, color: '#FFFFFF' }} />
        <Box>
          <Typography variant="subtitle2" fontWeight="bold">
            BEAM 메신저 앱 설치
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.9 }}>
            홈 화면에 추가하여 앱처럼 빠르고 편리하게 사용하세요.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Button
          size="small"
          variant="contained"
          onClick={handleInstallClick}
          sx={{
            bgcolor: '#FFFFFF',
            color: '#24A1DE',
            fontWeight: 'bold',
            borderRadius: 2,
            px: 1.5,
            '&:hover': { bgcolor: '#F0F4F8' },
          }}
        >
          설치
        </Button>
        <IconButton size="small" onClick={() => setIsVisible(false)} sx={{ color: '#FFFFFF' }}>
          <Close fontSize="small" />
        </IconButton>
      </Box>
    </Paper>
  );
};
