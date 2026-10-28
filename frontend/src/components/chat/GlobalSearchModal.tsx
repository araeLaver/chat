import React, { useState, useEffect, useRef } from 'react';
import { apiClient } from '../../api/axios';
import { useRoomStore } from '../../stores/roomStore';

interface SearchResultItem {
  id: number;
  content: string;
  senderName?: string;
  sender?: string;
  roomId: string;
  roomName?: string;
  timestamp: string;
  messageType?: string;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoom?: (roomId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectRoom,
}) => {
  const [keyword, setKeyword] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'ROOM' | 'DM'>('ALL');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<any>(null);

  const { setCurrentRoom } = useRoomStore();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setKeyword('');
      setResults([]);
    }
  }, [isOpen]);

  // Global Keyboard Shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open via parent or event
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSearch = (query: string, type: 'ALL' | 'ROOM' | 'DM') => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const params: any = { keyword: query.trim() };
    if (type !== 'ALL') {
      params.type = type;
    }

    apiClient
      .get<{ messages: SearchResultItem[] } | SearchResultItem[]>('/api/v1/search/messages', { params })
      .then((res) => {
        const data = res.data;
        if (Array.isArray(data)) {
          setResults(data);
        } else if (data && Array.isArray((data as any).messages)) {
          setResults((data as any).messages);
        } else {
          setResults([]);
        }
      })
      .catch((err) => {
        console.error('Search error:', err);
        setResults([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setKeyword(val);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      handleSearch(val, filterType);
    }, 300);
  };

  const onFilterChange = (newType: 'ALL' | 'ROOM' | 'DM') => {
    setFilterType(newType);
    if (keyword.trim()) {
      handleSearch(keyword, newType);
    }
  };

  const handleSelectResult = (item: SearchResultItem) => {
    if (item.roomId) {
      setCurrentRoom(item.roomId);
      onSelectRoom?.(item.roomId);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-[#17212b] border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
        {/* Search Input Header */}
        <div className="p-4 bg-[#0e1621] border-b border-gray-700/60 flex items-center gap-3">
          <span className="text-gray-400 text-lg">🔍</span>
          <input
            ref={inputRef}
            type="text"
            placeholder="메시지, 대화 내용, 키워드 검색... (Cmd+K)"
            value={keyword}
            onChange={onInputChange}
            className="flex-1 bg-transparent text-white placeholder-gray-500 text-sm focus:outline-none"
          />
          {keyword && (
            <button
              onClick={() => {
                setKeyword('');
                setResults([]);
              }}
              className="text-gray-400 hover:text-white text-xs px-2 py-1"
            >
              지우기
            </button>
          )}
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2 bg-[#121b22] border-b border-gray-800 flex items-center gap-2">
          {(['ALL', 'ROOM', 'DM'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onFilterChange(tab)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                filterType === tab
                  ? 'bg-[#24A1DE] text-white'
                  : 'bg-gray-800/80 text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab === 'ALL' ? '전체' : tab === 'ROOM' ? '그룹/채널' : '1:1 대화'}
            </button>
          ))}
          {results.length > 0 && (
            <span className="text-[11px] text-gray-400 ml-auto font-mono">
              {results.length}건 검색됨
            </span>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-2 text-gray-400 text-xs">
              <div className="w-8 h-8 border-3 border-[#24A1DE] border-t-transparent rounded-full animate-spin" />
              <span>검색 중...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">
              {keyword.trim()
                ? '일치하는 메시지가 없습니다.'
                : '키워드를 입력하면 모든 대화방을 실시간으로 검색합니다.'}
            </div>
          ) : (
            results.map((item, idx) => (
              <div
                key={item.id || idx}
                onClick={() => handleSelectResult(item)}
                className="p-3 rounded-xl bg-[#202b36] hover:bg-[#2b3947] border border-gray-700/50 hover:border-[#24A1DE]/50 cursor-pointer transition flex flex-col gap-1 active:scale-99"
              >
                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span className="font-semibold text-cyan-300">
                    {item.senderName || item.sender || '알 수 없음'}
                  </span>
                  <span className="font-mono text-[10px]">
                    {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ''}
                  </span>
                </div>
                <p className="text-xs text-gray-100 line-clamp-2 leading-relaxed">
                  {item.content}
                </p>
                {item.roomName && (
                  <span className="text-[10px] text-gray-400 bg-gray-800/70 self-start px-2 py-0.5 rounded-full mt-0.5">
                    📁 {item.roomName}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
