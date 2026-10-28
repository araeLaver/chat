import React, { useState, useRef, useEffect } from 'react';
import { Box, IconButton, Typography, keyframes } from '@mui/material';
import { Delete, Send } from '@mui/icons-material';

interface VoiceRecorderProps {
  onSendVoice: (audioFile: File) => void;
  onCancel: () => void;
}

const pulse = keyframes`
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.15); opacity: 0.6; }
  100% { transform: scale(1); opacity: 1; }
`;

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onSendVoice, onCancel }) => {
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    startRecording();
    return () => {
      cleanup();
    };
  }, []);

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : undefined,
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(200);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (e) {
      console.error('Microphone recording error:', e);
      onCancel();
    }
  };

  const handleStopAndSend = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;

    mediaRecorderRef.current.onstop = () => {
      const mime = mediaRecorderRef.current?.mimeType || 'audio/webm';
      const extension = mime.includes('mp4') ? 'mp4' : 'webm';
      const audioBlob = new Blob(audioChunksRef.current, { type: mime });
      const audioFile = new File([audioBlob], `voice_${Date.now()}.${extension}`, {
        type: mime,
      });

      onSendVoice(audioFile);
      cleanup();
    };

    mediaRecorderRef.current.stop();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        px: 2,
        py: 1,
        bgcolor: '#17212b',
        borderRadius: 3,
        border: '1px solid rgba(36, 161, 222, 0.4)',
      }}
    >
      {/* Blinking Recording Dot + Timer */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            bgcolor: '#ef4444',
            animation: `${pulse} 1.2s infinite ease-in-out`,
          }}
        />
        <Typography variant="body2" sx={{ color: '#fff', fontVariantNumeric: 'tabular-nums', fontWeight: 'bold' }}>
          음성 녹음 중 {formatTime(recordingSeconds)}
        </Typography>
      </Box>

      {/* Waveform Visualization Bars */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flex: 1, px: 3, justifyContent: 'center' }}>
        {[14, 24, 18, 30, 22, 12, 28, 16, 26, 20, 32, 15].map((h, i) => (
          <Box
            key={i}
            sx={{
              width: 3,
              height: `${h}px`,
              bgcolor: '#24A1DE',
              borderRadius: 2,
              animation: `${pulse} ${0.6 + (i % 5) * 0.2}s infinite alternate`,
            }}
          />
        ))}
      </Box>

      {/* Actions */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton size="small" onClick={onCancel} title="녹음 취소" sx={{ color: '#9ca3af', '&:hover': { color: '#ef4444' } }}>
          <Delete fontSize="small" />
        </IconButton>

        <IconButton
          size="small"
          onClick={handleStopAndSend}
          title="음성 메시지 전송"
          sx={{
            bgcolor: '#24A1DE',
            color: '#fff',
            '&:hover': { bgcolor: '#1b8bc2' },
          }}
        >
          <Send fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
};
