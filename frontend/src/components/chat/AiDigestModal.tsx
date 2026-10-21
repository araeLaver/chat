import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/axios';

interface ActionItem {
  type: 'SCHEDULE' | 'TODO' | 'PAYMENT' | 'LINK' | 'POLL';
  content: string;
  sender?: string;
  time?: string;
  keyword?: string;
  amount?: string;
  url?: string;
}

interface AiDigestData {
  summary: string[];
  actionItems: ActionItem[];
  topics: string[];
  sentiment: string;
  analyzedMessageCount: number;
  generatedAt: string;
}

interface AiDigestModalProps {
  roomId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const AiDigestModal: React.FC<AiDigestModalProps> = ({ roomId, isOpen, onClose }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [digest, setDigest] = useState<AiDigestData | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen && roomId) {
      setLoading(true);
      apiClient
        .get<AiDigestData>(`/api/v1/rooms/${roomId}/ai-digest`)
        .then((res: { data: AiDigestData }) => {
          setDigest(res.data);
        })
        .catch((err: unknown) => {
          console.error('Failed to load AI digest', err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, roomId]);

  if (!isOpen) return null;

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const getActionBadge = (type: string) => {
    switch (type) {
      case 'SCHEDULE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">📅 약속/일정</span>;
      case 'TODO':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300">✅ 할 일</span>;
      case 'PAYMENT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">💸 정산</span>;
      case 'LINK':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300">🔗 링크</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-500/20 text-gray-300">📌 안건</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#17212b] border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-4 bg-[#0e1621] border-b border-gray-700/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">✨</span>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                BEAM AI 대화 요약 & 액션
                <span className="text-[10px] px-2 py-0.5 bg-[#24A1DE]/20 text-[#24A1DE] rounded-full font-normal">
                  스마트 추출
                </span>
              </h3>
              <p className="text-[11px] text-gray-400">대화방의 흐름과 할 일을 1초 만에 파악합니다</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center text-sm transition"
          >
            ✕
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-gray-200">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-4 border-[#24A1DE] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-gray-400 animate-pulse">최근 대화 내역을 분석하는 중...</p>
            </div>
          ) : !digest ? (
            <div className="py-8 text-center text-xs text-gray-400">
              분석 데이터를 불러오지 못했습니다.
            </div>
          ) : (
            <>
              {/* Sentiment & Overview Banner */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-gray-800/60 border border-gray-700/50">
                <div className="flex items-center gap-2">
                  <span className="text-sm">분위기:</span>
                  <span className="text-xs font-semibold text-cyan-300">{digest.sentiment}</span>
                </div>
                <span className="text-[11px] text-gray-400">
                  최근 {digest.analyzedMessageCount}개 메시지 분석
                </span>
              </div>

              {/* 3-Bullet Summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <span>💡</span> 3줄 요약
                </h4>
                <div className="space-y-2">
                  {digest.summary.map((point, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-[#202b36] border border-gray-700/60 text-xs leading-relaxed text-gray-100 flex items-start gap-2.5 shadow-sm"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#24A1DE]/20 text-[#24A1DE] flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Topics / Hashtags */}
              {digest.topics && digest.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {digest.topics.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-gray-800/90 text-[11px] font-medium text-gray-300 border border-gray-700/50"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Action Items List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <span>📋</span> 감지된 액션 아이템 ({digest.actionItems.length})
                </h4>

                {digest.actionItems.length === 0 ? (
                  <div className="p-4 rounded-xl bg-gray-800/30 border border-dashed border-gray-700 text-center text-xs text-gray-400">
                    등록된 후속 조치나 일정이 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {digest.actionItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#1f2936] border border-gray-700/70 hover:border-gray-600 transition flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 overflow-hidden flex-1">
                          <div className="flex items-center gap-2">
                            {getActionBadge(item.type)}
                            {item.sender && (
                              <span className="text-[11px] font-medium text-gray-400">
                                {item.sender}
                              </span>
                            )}
                            {item.time && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono">
                                {item.time}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-200 break-words leading-snug">
                            {item.content}
                          </p>
                        </div>

                        <button
                          onClick={() => handleCopy(item.content, idx)}
                          className="px-2 py-1.5 rounded-lg bg-gray-700/80 hover:bg-gray-600 text-[11px] font-medium text-gray-300 flex-shrink-0 transition active:scale-95"
                          title="텍스트 복사"
                        >
                          {copiedIdx === idx ? '✓ 복사됨' : '복사'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-[#0e1621] border-t border-gray-700/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200 transition"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
