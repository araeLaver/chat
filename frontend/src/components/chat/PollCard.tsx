import React, { useState } from 'react';

export interface PollData {
  title: string;
  options: { text: string; votes: number }[];
  totalVotes: number;
  userVotedIndex?: number;
}

interface PollCardProps {
  data: PollData;
  isMine: boolean;
  onVote?: (index: number) => void;
}

export const PollCard: React.FC<PollCardProps> = ({ data, isMine: _isMine, onVote }) => {
  const [selected, setSelected] = useState<number | undefined>(data.userVotedIndex);
  const [localData, setLocalData] = useState<PollData>(data);

  const handleSelect = (idx: number) => {
    if (selected === idx) return; // already voted
    const newOptions = localData.options.map((opt, i) => {
      let count = opt.votes;
      if (selected === i) count = Math.max(0, count - 1);
      if (idx === i) count += 1;
      return { ...opt, votes: count };
    });
    const newTotal = selected !== undefined ? localData.totalVotes : localData.totalVotes + 1;
    setSelected(idx);
    setLocalData({
      ...localData,
      options: newOptions,
      totalVotes: newTotal,
      userVotedIndex: idx,
    });
    if (onVote) onVote(idx);
  };

  return (
    <div className="bg-[#17212B] border border-[#242F3D] rounded-2xl p-4 my-2 text-white max-w-sm shadow-lg">
      <div className="flex items-center space-x-2 mb-3">
        <span className="text-lg">📊</span>
        <h4 className="font-bold text-sm text-slate-100">{localData.title}</h4>
      </div>

      <div className="space-y-2">
        {localData.options.map((opt, i) => {
          const pct = localData.totalVotes > 0 ? Math.round((opt.votes / localData.totalVotes) * 100) : 0;
          const isSelected = selected === i;

          return (
            <div
              key={i}
              onClick={() => handleSelect(i)}
              className={`relative overflow-hidden rounded-xl border p-2.5 cursor-pointer transition-all ${
                isSelected
                  ? 'border-[#24A1DE] bg-[#24A1DE]/15'
                  : 'border-[#242F3D] bg-[#0E1621]/60 hover:bg-[#0E1621]'
              }`}
            >
              {/* Progress bar fill */}
              <div
                className={`absolute top-0 bottom-0 left-0 transition-all duration-500 ${
                  isSelected ? 'bg-[#24A1DE]/30' : 'bg-slate-700/30'
                }`}
                style={{ width: `${pct}%` }}
              />

              <div className="relative z-10 flex items-center justify-between text-xs">
                <span className={`font-medium ${isSelected ? 'text-[#24A1DE] font-bold' : 'text-slate-200'}`}>
                  {opt.text}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {pct}% ({opt.votes}표)
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 pt-2 border-t border-[#242F3D]/60 flex items-center justify-between text-[11px] text-slate-400">
        <span>총 {localData.totalVotes}명 참여</span>
        <span className="text-emerald-400 font-medium">실시간 집계 중</span>
      </div>
    </div>
  );
};
export default PollCard;
