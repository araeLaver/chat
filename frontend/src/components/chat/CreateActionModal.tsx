import React, { useState } from 'react';

interface CreateActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendActionMessage: (content: string, type: 'poll' | 'bill') => void;
}

export const CreateActionModal: React.FC<CreateActionModalProps> = ({
  isOpen,
  onClose,
  onSendActionMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'poll' | 'bill'>('poll');

  // Poll state
  const [pollTitle, setPollTitle] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);

  // Split bill state
  const [billTitle, setBillTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [memberCount, setMemberCount] = useState<string>('2');
  const [bankName, setBankName] = useState('토스뱅크');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');

  if (!isOpen) return null;

  const handleAddOption = () => {
    if (pollOptions.length < 6) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleOptionChange = (idx: number, val: string) => {
    const updated = [...pollOptions];
    updated[idx] = val;
    setPollOptions(updated);
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = pollOptions.filter((o) => o.trim().length > 0);
    if (!pollTitle.trim() || validOpts.length < 2) {
      alert('투표 제목과 최소 2개 이상의 항목을 입력해주세요.');
      return;
    }

    const payload = JSON.stringify({
      title: pollTitle.trim(),
      options: validOpts.map((text) => ({ text, votes: 0 })),
      totalVotes: 0,
    });

    onSendActionMessage(`[POLL:${payload}]`, 'poll');
    onClose();
  };

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(totalAmount, 10);
    const count = parseInt(memberCount, 10);
    if (isNaN(amount) || amount <= 0 || isNaN(count) || count < 2) {
      alert('유효한 총 정산 금액과 참여 인원수(2명 이상)를 입력해주세요.');
      return;
    }

    const perPerson = Math.ceil(amount / count);
    const payload = JSON.stringify({
      title: billTitle.trim() || '회식 / 모임 1초 N빵 정산',
      totalAmount: amount,
      totalMembers: count,
      perPersonAmount: perPerson,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountHolder: accountHolder.trim(),
    });

    onSendActionMessage(`[BILL:${payload}]`, 'bill');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#17212B] text-white border border-[#242F3D] rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header Tabs */}
        <div className="flex border-b border-[#242F3D] bg-[#0E1621]">
          <button
            onClick={() => setActiveTab('poll')}
            className={`flex-1 py-3.5 text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 ${
              activeTab === 'poll'
                ? 'text-[#24A1DE] border-b-2 border-[#24A1DE] bg-[#17212B]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>📊</span>
            <span>실시간 투표</span>
          </button>
          <button
            onClick={() => setActiveTab('bill')}
            className={`flex-1 py-3.5 text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 ${
              activeTab === 'bill'
                ? 'text-emerald-400 border-b-2 border-emerald-400 bg-[#17212B]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>💸</span>
            <span>1초 N빵 정산</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 text-slate-400 hover:text-white hover:bg-[#242F3D] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">
          {activeTab === 'poll' ? (
            <form onSubmit={handleCreatePoll} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">투표 질문</label>
                <input
                  type="text"
                  placeholder="예: 오늘 점심 메뉴 뭐 먹을까요?"
                  value={pollTitle}
                  onChange={(e) => setPollTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-[#24A1DE] rounded-xl text-xs text-white placeholder-slate-500 outline-none transition-colors"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">선택 항목 (최대 6개)</label>
                {pollOptions.map((opt, i) => (
                  <input
                    key={i}
                    type="text"
                    placeholder={`항목 ${i + 1}`}
                    value={opt}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#0E1621] border border-[#242F3D] focus:border-[#24A1DE] rounded-xl text-xs text-white placeholder-slate-500 outline-none transition-colors"
                    required={i < 2}
                  />
                ))}
                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="text-xs text-[#24A1DE] hover:underline font-semibold flex items-center space-x-1 mt-1"
                  >
                    <span>+ 항목 추가하기</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#24A1DE] hover:bg-[#1E88E5] text-white font-bold rounded-xl text-xs shadow-lg shadow-[#24A1DE]/25 transition-all mt-4"
              >
                📊 대화방에 투표 등록하기
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateBill} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">정산 제목</label>
                <input
                  type="text"
                  placeholder="예: 1차 삼겹살 회식비"
                  value={billTitle}
                  onChange={(e) => setBillTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white placeholder-slate-500 outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">총 결제 금액 (원)</label>
                  <input
                    type="number"
                    placeholder="120000"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white placeholder-slate-500 outline-none transition-colors font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">참여 인원 (명)</label>
                  <input
                    type="number"
                    min="2"
                    max="100"
                    value={memberCount}
                    onChange={(e) => setMemberCount(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white placeholder-slate-500 outline-none transition-colors font-mono"
                    required
                  />
                </div>
              </div>

              {totalAmount && memberCount && parseInt(memberCount, 10) > 0 && (
                <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex justify-between items-center font-bold">
                  <span>1인당 송금 금액:</span>
                  <span className="text-sm font-mono text-emerald-200">
                    {Math.ceil(parseInt(totalAmount, 10) / parseInt(memberCount, 10)).toLocaleString()}원
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">은행</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-2.5 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white outline-none"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-slate-300 block mb-1">계좌번호</label>
                  <input
                    type="text"
                    placeholder="1000-1234-5678"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white font-mono outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">예금주</label>
                <input
                  type="text"
                  placeholder="예: 홍길동"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0E1621] border border-[#242F3D] focus:border-emerald-400 rounded-xl text-xs text-white outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/25 transition-all mt-4"
              >
                💸 1초 N빵 정산 요청 전송하기
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
export default CreateActionModal;
