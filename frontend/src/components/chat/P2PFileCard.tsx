import React, { useState, useEffect } from 'react';
import { webrtcTransferManager, type P2PFileMetadata, type P2PTransferProgress } from '../../utils/webrtcFileTransfer';

interface P2PFileCardProps {
  content: string; // JSON string of P2PFileMetadata
  isMine: boolean;
  roomId?: string;
}

export const P2PFileCard: React.FC<P2PFileCardProps> = ({ content, isMine, roomId = '' }) => {
  const [metadata, setMetadata] = useState<P2PFileMetadata | null>(null);
  const [progress, setProgress] = useState<P2PTransferProgress>({
    fileId: '',
    transferredBytes: 0,
    totalBytes: 0,
    progressPercent: 0,
    speedMBs: 0,
    status: 'idle',
  });

  useEffect(() => {
    try {
      const parsed = JSON.parse(content) as P2PFileMetadata;
      setMetadata(parsed);

      webrtcTransferManager.onProgress(parsed.fileId, (p) => {
        setProgress(p);
      });
    } catch {
      // Fallback
    }
  }, [content]);

  if (!metadata) {
    return (
      <div className="p-3 bg-red-900/30 border border-red-500/50 rounded-xl text-red-200 text-xs">
        ⚠️ 파일 정보 파싱 실패
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleStartDownload = () => {
    webrtcTransferManager.requestDownload(metadata, roomId);
  };

  const isTransferring = progress.status === 'transferring' || progress.status === 'connecting';
  const isCompleted = progress.status === 'completed';

  return (
    <div className="min-w-[280px] max-w-[340px] bg-[#17212b] border border-[#24A1DE]/40 rounded-2xl p-4 shadow-xl text-white select-none">
      {/* Header Badge */}
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-gray-700/50">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">⚡</span>
          <span className="text-xs font-bold tracking-wider text-[#24A1DE] uppercase">
            P2P Direct Beam
          </span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-medium">
          용량 무제한
        </span>
      </div>

      {/* File Info */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-[#24A1DE]/20 border border-[#24A1DE]/40 flex items-center justify-center text-2xl flex-shrink-0">
          📁
        </div>
        <div className="overflow-hidden flex-1">
          <p className="text-sm font-semibold truncate text-gray-100" title={metadata.fileName}>
            {metadata.fileName}
          </p>
          <p className="text-xs text-gray-400 mt-0.5 font-mono">
            {formatBytes(metadata.fileSize)} • 서버 저장 0원
          </p>
        </div>
      </div>

      {/* Transfer Progress / Actions */}
      {isMine ? (
        <div className="space-y-2">
          {isTransferring ? (
            <div>
              <div className="flex justify-between text-xs text-gray-300 mb-1">
                <span>전송 중 ({progress.speedMBs} MB/s)</span>
                <span className="font-bold text-[#24A1DE]">{progress.progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-gray-700/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#24A1DE] to-cyan-400 transition-all duration-300"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>
          ) : isCompleted ? (
            <div className="p-2 rounded-xl bg-green-500/20 border border-green-500/40 text-green-300 text-xs font-semibold text-center">
              ✅ 수신자에게 전송 완료됨
            </div>
          ) : (
            <div className="p-2 rounded-xl bg-gray-800/80 border border-gray-700 text-gray-400 text-xs text-center flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#24A1DE] animate-ping" />
              상대방이 다운로드 버튼을 누르면 직통 전송됩니다
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {isTransferring ? (
            <div>
              <div className="flex justify-between text-xs text-gray-300 mb-1">
                <span>직통 수신 중 ({progress.speedMBs} MB/s)</span>
                <span className="font-bold text-cyan-400">{progress.progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-gray-700/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-[#24A1DE] transition-all duration-300"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>
          ) : isCompleted ? (
            <div className="p-2 rounded-xl bg-green-500/20 border border-green-500/40 text-green-300 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
              <span>🎉 다운로드 완료! 로컬에 저장되었습니다</span>
            </div>
          ) : (
            <button
              onClick={handleStartDownload}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#24A1DE] to-cyan-500 hover:from-[#1b8bc2] hover:to-cyan-600 text-white font-bold text-xs shadow-lg shadow-[#24A1DE]/25 transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <span>⚡</span>
              <span>1초 직통 P2P 다운로드 시작</span>
            </button>
          )}
        </div>
      )}

      {/* Footer Info */}
      <div className="mt-2.5 pt-2 border-t border-gray-800/80 text-[10px] text-gray-500 text-center">
        🔒 WebRTC DTLS 종단간 암호화 • 기한 만료 없음
      </div>
    </div>
  );
};
