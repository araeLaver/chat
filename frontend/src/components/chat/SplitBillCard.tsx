import React, { useState } from 'react';

export interface SplitBillData {
  title: string;
  totalAmount: number;
  totalMembers: number;
  perPersonAmount: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  completedMembers?: string[];
}

interface SplitBillCardProps {
  data: SplitBillData;
  isMine: boolean;
}

export const SplitBillCard: React.FC<SplitBillCardProps> = ({ data, isMine }) => {
  const [hasPaid, setHasPaid] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(`${data.bankName} ${data.accountNumber}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openToss = () => {
    // Toss deep link with prefilled amount
    const tossUrl = `supertoss://send?amount=${data.perPersonAmount}&bank=${encodeURIComponent(data.bankName)}&accountNo=${data.accountNumber}`;
    window.location.href = tossUrl;
    setTimeout(() => {
      // Fallback: Copy to clipboard if app didn't open
      handleCopyAccount();
    }, 500);
  };

  return (
    <div className="bg-[#17212B] border border-[#242F3D] rounded-2xl p-4 my-2 text-white max-w-sm shadow-xl space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#242F3D]/80 pb-2.5">
        <div className="flex items-center space-x-2">
          <span className="text-xl">💸</span>
          <div>
            <h4 className="font-bold text-sm text-slate-100">{data.title || '1초 N빵 정산'}</h4>
            <p className="text-[11px] text-slate-400">총 {data.totalMembers}명 균등 분할</p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
          1인당 {data.perPersonAmount.toLocaleString()}원
        </span>
      </div>

      {/* Amount details */}
      <div className="bg-[#0E1621] p-3 rounded-xl border border-[#242F3D] space-y-1.5 text-xs">
        <div className="flex justify-between text-slate-400">
          <span>총 정산 금액:</span>
          <span className="font-semibold text-slate-200">{data.totalAmount.toLocaleString()}원</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>입금 계좌:</span>
          <span className="font-mono text-slate-200">
            {data.bankName} {data.accountNumber} ({data.accountHolder})
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          onClick={openToss}
          className="py-2.5 px-3 bg-[#0064FF] hover:bg-[#0052D4] text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-[#0064FF]/25 transition-all"
        >
          <span>🚀 토스로 1초 송금</span>
        </button>
        <button
          onClick={handleCopyAccount}
          className="py-2.5 px-3 bg-[#242F3D] hover:bg-[#2F3D4F] text-slate-200 font-semibold rounded-xl text-xs flex items-center justify-center space-x-1 transition-colors"
        >
          <span>{copied ? '✅ 복사 완료!' : '📋 계좌번호 복사'}</span>
        </button>
      </div>

      {/* Payment check status */}
      {!isMine && (
        <button
          onClick={() => setHasPaid(!hasPaid)}
          className={`w-full py-2 rounded-xl text-xs font-bold transition-all border ${
            hasPaid
              ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300'
              : 'bg-transparent border-[#242F3D] hover:border-slate-500 text-slate-400'
          }`}
        >
          {hasPaid ? '✅ 정산(송금) 완료했습니다' : '⬜ 송금 후 정산 완료 체크하기'}
        </button>
      )}
    </div>
  );
};
export default SplitBillCard;
