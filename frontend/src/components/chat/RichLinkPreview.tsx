import React, { useState } from 'react';
import { Box, Typography, Paper, IconButton, Button } from '@mui/material';
import { PlayArrow, OpenInNew, YouTube, Language } from '@mui/icons-material';

interface RichLinkPreviewProps {
  content: string;
}

function extractYouTubeId(url: string): string | null {
  const regExp = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

export const RichLinkPreview: React.FC<RichLinkPreviewProps> = ({ content }) => {
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

  // Extract first valid http/https URL
  const urlMatch = content.match(/https?:\/\/[^\s<>"']+/i);
  if (!urlMatch) return null;

  const rawUrl = urlMatch[0];
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return null;
  }

  const youtubeId = extractYouTubeId(rawUrl);

  // 1. Inline YouTube Player Card
  if (youtubeId) {
    const thumbnailUrl = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;

    return (
      <Paper
        elevation={2}
        sx={{
          mt: 1,
          borderRadius: 2,
          overflow: 'hidden',
          bgcolor: '#0F0F0F',
          color: '#fff',
          maxWidth: 340,
          border: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        {playingVideoId === youtubeId ? (
          <Box sx={{ position: 'relative', pt: '56.25%', width: '100%' }}>
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
              title="YouTube inline player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 0,
              }}
            />
          </Box>
        ) : (
          <Box
            onClick={() => setPlayingVideoId(youtubeId)}
            sx={{
              position: 'relative',
              cursor: 'pointer',
              height: 180,
              backgroundImage: `url(${thumbnailUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              '&:hover .play-btn': {
                transform: 'scale(1.12)',
                bgcolor: '#FF0000',
              },
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%)',
              }}
            />
            <IconButton
              className="play-btn"
              sx={{
                bgcolor: 'rgba(255, 0, 0, 0.88)',
                color: '#fff',
                width: 54,
                height: 54,
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              }}
            >
              <PlayArrow sx={{ fontSize: 32 }} />
            </IconButton>
            <Box
              sx={{
                position: 'absolute',
                bottom: 8,
                left: 10,
                right: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <YouTube sx={{ color: '#FF0000', fontSize: 20 }} />
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#fff' }}>
                  채팅방 내 즉시 재생 (인라인 플레이어)
                </Typography>
              </Box>
            </Box>
          </Box>
        )}
      </Paper>
    );
  }

  // 2. General Smart Link Unfurling Card
  const hostname = parsedUrl.hostname.replace(/^www\./, '');
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
  const pathSummary =
    parsedUrl.pathname && parsedUrl.pathname !== '/'
      ? decodeURIComponent(parsedUrl.pathname).slice(0, 48)
      : hostname;

  return (
    <Paper
      variant="outlined"
      sx={{
        mt: 1,
        p: 1.25,
        borderRadius: 2,
        bgcolor: 'background.paper',
        color: 'text.primary',
        maxWidth: 320,
        borderLeft: '4px solid #24A1DE',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.75,
        boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          component="img"
          src={faviconUrl}
          alt={hostname}
          onError={(e: any) => {
            e.target.style.display = 'none';
          }}
          sx={{ width: 20, height: 20, borderRadius: 0.5 }}
        />
        <Typography
          variant="caption"
          sx={{ fontWeight: 800, color: '#24A1DE', textTransform: 'uppercase', letterSpacing: 0.3 }}
        >
          {hostname}
        </Typography>
      </Box>

      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          fontSize: '0.82rem',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {pathSummary}
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.25 }}>
        <Button
          size="small"
          variant="text"
          href={rawUrl}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNew sx={{ fontSize: '13px !important' }} />}
          startIcon={<Language sx={{ fontSize: '13px !important' }} />}
          sx={{
            fontSize: '0.72rem',
            py: 0.25,
            px: 1,
            textTransform: 'none',
            fontWeight: 700,
          }}
        >
          링크 열기
        </Button>
      </Box>
    </Paper>
  );
};
