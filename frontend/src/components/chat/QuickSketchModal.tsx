import React, { useRef, useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
} from '@mui/material';
import {
  Close,
  Brush,
  DeleteSweep,
  Send,
  Undo,
} from '@mui/icons-material';

interface QuickSketchModalProps {
  open: boolean;
  onClose: () => void;
  onSendSketch: (file: File) => void;
}

const COLORS = [
  { label: '네온 블루', value: '#38BDF8' },
  { label: '에메랄드', value: '#34D399' },
  { label: '골드 옐로우', value: '#FBBF24' },
  { label: '코랄 레드', value: '#F87171' },
  { label: '바이올렛', value: '#C084FC' },
  { label: '화이트', value: '#FFFFFF' },
];

export const QuickSketchModal: React.FC<QuickSketchModalProps> = ({
  open,
  onClose,
  onSendSketch,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#38BDF8');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [history, setHistory] = useState<ImageData[]>([]);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        initCanvas();
      }, 50);
    }
  }, [open]);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#181825';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    } else {
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.closePath();
      setHistory((prev) => [...prev.slice(-10), ctx.getImageData(0, 0, canvas.width, canvas.height)]);
    }
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const nextHistory = history.slice(0, -1);
    const prevImage = nextHistory[nextHistory.length - 1];
    ctx.putImageData(prevImage, 0, 0);
    setHistory(nextHistory);
  };

  const handleClear = () => {
    initCanvas();
  };

  const handleSend = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `beam_sketch_${Date.now()}.png`, { type: 'image/png' });
      onSendSketch(file);
      onClose();
    }, 'image/png');
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          bgcolor: '#1E1E2E',
          color: '#fff',
          py: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Brush sx={{ color: '#38BDF8' }} />
          <Typography variant="subtitle1" fontWeight={700}>
            🎨 1초 인룸 화이트보드 & 약도 스케치
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, bgcolor: '#11111B' }}>
        {/* 툴바 */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 1.5,
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {COLORS.map((c) => (
              <Tooltip key={c.value} title={c.label}>
                <Box
                  onClick={() => setStrokeColor(c.value)}
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    bgcolor: c.value,
                    cursor: 'pointer',
                    border: strokeColor === c.value ? '3px solid #fff' : '2px solid rgba(255,255,255,0.2)',
                    transform: strokeColor === c.value ? 'scale(1.15)' : 'scale(1)',
                    transition: 'all 0.15s',
                  }}
                />
              </Tooltip>
            ))}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {[2, 4, 8].map((w) => (
              <Button
                key={w}
                size="small"
                variant={strokeWidth === w ? 'contained' : 'outlined'}
                onClick={() => setStrokeWidth(w)}
                sx={{
                  minWidth: 36,
                  py: 0.25,
                  px: 1,
                  fontSize: '0.7rem',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.25)',
                }}
              >
                {w === 2 ? '얇게' : w === 4 ? '보통' : '굵게'}
              </Button>
            ))}

            <Tooltip title="실행 취소">
              <IconButton size="small" onClick={handleUndo} sx={{ color: '#CBD5E1' }}>
                <Undo fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="전체 지우기">
              <IconButton size="small" onClick={handleClear} sx={{ color: '#F87171' }}>
                <DeleteSweep fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* 캔버스 영역 */}
        <Box
          sx={{
            borderRadius: 2,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
            touchAction: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            width={540}
            height={320}
            style={{ width: '100%', height: 300, display: 'block', cursor: 'crosshair' }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ bgcolor: '#1E1E2E', px: 2, py: 1.25 }}>
        <Button onClick={onClose} sx={{ color: '#94A3B8' }}>
          취소
        </Button>
        <Button
          variant="contained"
          startIcon={<Send />}
          onClick={handleSend}
          sx={{
            bgcolor: '#24A1DE',
            fontWeight: 700,
            '&:hover': { bgcolor: '#1B86BA' },
          }}
        >
          스케치 즉시 전송
        </Button>
      </DialogActions>
    </Dialog>
  );
};
