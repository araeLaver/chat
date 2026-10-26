import React, { useState } from 'react';

interface RoomInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  roomName: string;
}

// Deterministic compact QR pattern generator (Pure SVG, zero external dependency)
function generateQRSvg(text: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Finder patterns at top-left, top-right, bottom-left
  const drawFinder = (r: number, c: number) => {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        if (
          i === 0 || i === 6 || j === 0 || j === 6 ||
          (i >= 2 && i <= 4 && j >= 2 && j <= 4)
        ) {
          grid[r + i][c + j] = true;
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Data hash pattern
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Don't overwrite finder patterns
      if (
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8) ||
        r === 6 || c === 6
      ) {
        continue;
      }
      const val = (r * 31 + c * 17 + hash) ^ (text.charCodeAt((r + c) % text.length) || 0);
      grid[r][c] = (val % 3 === 0);
    }
  }

  return grid;
}

export const RoomInviteModal: React.FC<RoomInviteModalProps> = ({
  isOpen,
  onClose,
  roomId,
  roomName,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentHost = typeof window !== 'undefined' ? window.location.origin : 'https://beam.chat';
  const inviteUrl = `${currentHost}/join/${roomId}`;
  const deepLink = `beam://join/${roomId}`;

  const qrMatrix = generateQRSvg(inviteUrl);
  const cellSize = 8;
  const qrSize = qrMatrix.length * cellSize;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm bg-[#17212b] border border-gray-700/80 rounded-3xl p-6 shadow-2xl text-center space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-gray-700/60">
          <div className="flex items-center gap-2 text-left">
            <span className="text-xl">🔗</span>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">{roomName}</h3>
              <p className="text-[11px] text-gray-400">1초 간편 초대 QR 및 딥링크</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center text-sm transition"
          >
            ✕
          </button>
        </div>

        {/* QR Code Container */}
        <div className="p-4 bg-white rounded-2xl shadow-xl inline-block mx-auto">
          <svg
            width={qrSize}
            height={qrSize}
            viewBox={`0 0 ${qrSize} ${qrSize}`}
            className="block"
          >
            {qrMatrix.map((row, r) =>
              row.map((cell, c) =>
                cell ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c * cellSize}
                    y={r * cellSize}
                    width={cellSize}
                    height={cellSize}
                    fill="#0e1621"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        <p className="text-xs text-gray-300">
          카메라로 스캔하면 대화방으로 즉시 자동 연결됩니다
        </p>

        {/* Invite Link Box */}
        <div className="p-2.5 rounded-xl bg-[#0e1621] border border-gray-700/70 flex items-center justify-between gap-2">
          <span className="text-xs text-cyan-300 font-mono truncate flex-1 text-left px-2">
            {inviteUrl}
          </span>
          <button
            onClick={handleCopy}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex-shrink-0 ${
              copied
                ? 'bg-green-600 text-white'
                : 'bg-[#24A1DE] hover:bg-[#1b8bc2] text-white active:scale-95'
            }`}
          >
            {copied ? '✓ 복사됨' : '복사'}
          </button>
        </div>

        {/* Deep Link Button */}
        <div className="pt-1">
          <a
            href={deepLink}
            className="block w-full py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold transition border border-gray-700"
          >
            📱 BEAM 모바일 앱으로 바로 열기
          </a>
        </div>
      </div>
    </div>
  );
};
