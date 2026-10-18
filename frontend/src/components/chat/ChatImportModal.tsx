import React, { useState, useRef } from 'react';
import axios from '../../api/axios';

interface ParsedMessageItem {
  senderName: string;
  content: string;
  timestamp: string;
}

interface PreviewData {
  totalParsed: number;
  participants: Record<string, number>;
  startDate: string;
  endDate: string;
  detectedFormat: string;
  sampleMessages: ParsedMessageItem[];
}

interface ChatImportModalProps {
  roomId: number | string;
  roomName: string;
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: () => void;
}

export const ChatImportModal: React.FC<ChatImportModalProps> = ({
  roomId,
  roomName,
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [, setFile] = useState<File | null>(null);
  const [textPreview, setTextPreview] = useState<string>('');
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [importing, setImporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    await processFile(selected);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    await processFile(dropped);
  };

  const processFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setLoading(true);

    try {
      const text = await selectedFile.text();
      setTextPreview(text);

      // Call preview API
      const res = await axios.post(`/rooms/${roomId}/migration/preview`, { text });
      setPreviewData(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.error || '대화 파일 분석 중 오류가 발생했습니다. 카카오톡 내보내기 txt 파일인지 확인해주세요.');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!textPreview) return;
    setImporting(true);
    setError(null);

    try {
      await axios.post(`/rooms/${roomId}/migration/execute`, { text: textPreview });
      alert(`🎉 성공! 카카오톡 대화 ${previewData?.totalParsed.toLocaleString()}건이 복원되었습니다.`);
      onImportSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || '대화 복원 중 오류가 발생했습니다.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#17212B] text-white border border-[#242F3D] rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242F3D] bg-[#0E1621]">
          <div className="flex items-center space-x-2">
            <span className="text-xl">📥</span>
            <div>
              <h3 className="text-base font-semibold text-white">카카오톡 / 텔레그램 대화 1초 가져오기</h3>
              <p className="text-xs text-slate-400">대상 방: [{roomName}] 과거 타임스탬프 및 작성자 완벽 복원</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-[#242F3D] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {!previewData && !loading && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#24A1DE]/40 hover:border-[#24A1DE] bg-[#0E1621]/60 hover:bg-[#0E1621] rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3"
            >
              <div className="w-14 h-14 rounded-full bg-[#24A1DE]/10 flex items-center justify-center text-2xl text-[#24A1DE]">
                📄
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-200">
                  카카오톡 내보내기 텍스트 파일 (.txt)을 드래그하거나 클릭하여 선택하세요
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  카카오톡 대화방 설정 → 대화 내용 내보내기 → 텍스트만 보내기 파일 지원
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}

          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#24A1DE] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-slate-300">카카오톡 대화 내역 고속 분석 중...</p>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-300 flex items-center space-x-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {previewData && !loading && (
            <div className="space-y-4">
              {/* Stats Card */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#0E1621] p-3 rounded-xl border border-[#242F3D] text-center">
                  <div className="text-xs text-slate-400">총 메시지</div>
                  <div className="text-lg font-bold text-[#24A1DE] mt-0.5">
                    {previewData.totalParsed.toLocaleString()}건
                  </div>
                </div>
                <div className="bg-[#0E1621] p-3 rounded-xl border border-[#242F3D] text-center">
                  <div className="text-xs text-slate-400">참여자</div>
                  <div className="text-lg font-bold text-emerald-400 mt-0.5">
                    {Object.keys(previewData.participants).length}명
                  </div>
                </div>
                <div className="bg-[#0E1621] p-3 rounded-xl border border-[#242F3D] text-center">
                  <div className="text-xs text-slate-400">감지 포맷</div>
                  <div className="text-xs font-semibold text-purple-400 mt-1 truncate">
                    {previewData.detectedFormat}
                  </div>
                </div>
              </div>

              {/* Date & Participants info */}
              <div className="bg-[#0E1621] p-4 rounded-xl border border-[#242F3D] space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">📅 대화 기간:</span>
                  <span className="font-mono text-slate-200">
                    {previewData.startDate} ~ {previewData.endDate}
                  </span>
                </div>
                <div>
                  <div className="text-slate-400 mb-1">👥 참여자별 발신 수:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(previewData.participants).map(([name, count]) => (
                      <span
                        key={name}
                        className="bg-[#242F3D] text-slate-200 px-2.5 py-1 rounded-full text-[11px]"
                      >
                        {name} ({count}건)
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sample Messages Preview */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">💬 대화 복원 미리보기 (상위 5건)</div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {previewData.sampleMessages.map((msg, i) => (
                    <div
                      key={i}
                      className="bg-[#0E1621]/70 p-2.5 rounded-lg border border-[#242F3D]/60 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-0.5">
                        <span className="font-semibold text-[#24A1DE]">{msg.senderName}</span>
                        <span className="font-mono text-[10px]">{msg.timestamp}</span>
                      </div>
                      <div className="text-slate-200 text-xs truncate">{msg.content}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setPreviewData(null);
                  setFile(null);
                  setTextPreview('');
                }}
                className="text-xs text-slate-400 hover:text-slate-200 underline"
              >
                ← 다른 파일 선택하기
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#242F3D] bg-[#0E1621] flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            disabled={importing}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-[#242F3D] transition-colors"
          >
            취소
          </button>
          {previewData && (
            <button
              onClick={handleExecuteImport}
              disabled={importing}
              className="px-5 py-2 text-xs font-bold text-white bg-[#24A1DE] hover:bg-[#1E88E5] rounded-xl transition-all shadow-lg shadow-[#24A1DE]/25 flex items-center space-x-2 disabled:opacity-50"
            >
              {importing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>대화 복원 중...</span>
                </>
              ) : (
                <>
                  <span>📥 지금 BEAM 대화방으로 1초 복원하기</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
