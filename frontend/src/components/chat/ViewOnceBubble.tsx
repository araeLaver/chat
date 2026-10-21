import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';

interface ViewOnceBubbleProps {
  messageId?: number;
  roomId?: string;
  content: string;
  isMine: boolean;
  isDeleted?: boolean;
}

export const ViewOnceBubble: React.FC<ViewOnceBubbleProps> = ({
  messageId,
  roomId,
  content,
  isMine: _isMine,
  isDeleted,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(5);
  const [burned, setBurned] = useState<boolean>(isDeleted || false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isOpen && !burned && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isOpen && timeLeft === 0 && !burned) {
      setBurned(true);
      // Trigger burn API
      if (roomId && messageId) {
        axios.post(`/rooms/${roomId}/messages/${messageId}/burn`).catch(() => {});
      }
    }
    return () => clearTimeout(timer);
  }, [isOpen, timeLeft, burned, roomId, messageId]);

  if (burned || isDeleted) {
    return (
      <div className="bg-[#0E1621]/90 border border-red-500/30 rounded-xl px-3.5 py-2 my-1 text-xs text-red-400 flex items-center space-x-2">
        <span>🔥</span>
        <span className="italic font-medium">열람 후 자동 파기된 1회용 메시지입니다.</span>
      </div>
    );
  }

  if (!isOpen) {
    return (
      <div
        onClick={() => setIsOpen(true)}
        className="bg-gradient-to-r from-purple-950/60 to-indigo-950/60 hover:from-purple-900/70 hover:to-indigo-900/70 border border-purple-500/40 rounded-xl px-4 py-3 my-1 cursor-pointer transition-all shadow-md flex items-center justify-between space-x-3 group"
      >
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center text-sm group-hover:scale-110 transition-transform">
            👁️
          </div>
          <div>
            <div className="text-xs font-bold text-purple-200">1회 열람 안심 메시지</div>
            <div className="text-[11px] text-purple-300/80">탭하여 확인 (확인 후 5초 뒤 자동 폭파)</div>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-purple-400 group-hover:text-purple-200">
          보기 →
        </span>
      </div>
    );
  }

  // Opened state: show content with 5-sec countdown
  return (
    <div className="bg-[#17212B] border-2 border-red-500/60 rounded-xl p-3.5 my-1 text-white shadow-xl space-y-2 animate-in zoom-in-95 duration-150">
      <div className="flex items-center justify-between border-b border-[#242F3D] pb-1.5 text-[11px]">
        <div className="flex items-center space-x-1.5 text-red-400 font-bold">
          <span className="animate-pulse">🔥</span>
          <span>{timeLeft}초 후 메시지가 영구 삭제됩니다</span>
        </div>
        <span className="font-mono bg-red-950/80 border border-red-500/50 text-red-300 px-2 py-0.5 rounded-full text-[10px]">
          {timeLeft}s
        </span>
      </div>

      <div className="text-sm font-medium text-slate-100 py-1 break-words">
        {content}
      </div>

      <div className="w-full bg-[#0E1621] h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-red-500 h-full transition-all duration-1000 ease-linear rounded-full"
          style={{ width: `${(timeLeft / 5) * 100}%` }}
        />
      </div>
    </div>
  );
};
export default ViewOnceBubble;
