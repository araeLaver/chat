import React, { useState, useRef, useEffect } from 'react';
import { Box, IconButton, Typography, Slider } from '@mui/material';
import { PlayArrow, Pause } from '@mui/icons-material';

interface VoiceBubbleProps {
  audioUrl: string;
  isMine: boolean;
}

export const VoiceBubble: React.FC<VoiceBubbleProps> = ({ audioUrl, isMine }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      setDuration(audio.duration || 0);
    };

    audio.ontimeupdate = () => {
      setCurrentTime(audio.currentTime);
    };

    audio.onended = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [audioUrl]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((e) => console.warn('Audio play error:', e));
      setIsPlaying(true);
    }
  };

  const handleSeek = (_: any, value: number | number[]) => {
    const seekTime = value as number;
    if (audioRef.current) {
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  };

  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minWidth: 220,
        maxWidth: 320,
        py: 0.5,
        px: 1,
        borderRadius: 2,
        bgcolor: isMine ? 'rgba(0, 0, 0, 0.15)' : 'rgba(255, 255, 255, 0.08)',
      }}
    >
      <IconButton
        onClick={togglePlay}
        size="small"
        sx={{
          bgcolor: '#24A1DE',
          color: '#fff',
          width: 38,
          height: 38,
          '&:hover': { bgcolor: '#1b8bc2' },
          flexShrink: 0,
        }}
      >
        {isPlaying ? <Pause fontSize="small" /> : <PlayArrow fontSize="small" />}
      </IconButton>

      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <Slider
          size="small"
          value={currentTime}
          max={duration || 1}
          onChange={handleSeek}
          sx={{
            color: '#24A1DE',
            height: 4,
            py: 1,
            '& .MuiSlider-thumb': {
              width: 10,
              height: 10,
              '&:hover, &.Mui-focusVisible': {
                boxShadow: '0 0 0 6px rgba(36, 161, 222, 0.16)',
              },
            },
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: -0.5 }}>
          <Typography variant="caption" sx={{ fontSize: '0.68rem', opacity: 0.8, fontVariantNumeric: 'tabular-nums' }}>
            {formatTime(currentTime)}
          </Typography>
          <Typography variant="caption" sx={{ fontSize: '0.68rem', opacity: 0.8, fontVariantNumeric: 'tabular-nums' }}>
            {formatTime(duration)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};
