import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { useAuthStore } from '../stores/authStore';

interface RoomInviteInfo {
  id: number;
  roomName: string;
  description?: string;
  currentMembers: number;
  maxMembers: number;
  roomImageUrl?: string;
  handle?: string;
  roomType: string;
}

export const JoinPage: React.FC = () => {
  const { identifier } = useParams<{ identifier: string }>();
  const navigate = useNavigate();
  const { user, token, login } = useAuthStore();

  const [room, setRoom] = useState<RoomInviteInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [joining, setJoining] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [guestName, setGuestName] = useState<string>('');

  useEffect(() => {
    if (!identifier) return;
    const fetchRoom = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await axios.get(`/rooms/invite/${identifier}`);
        setRoom(res.data);
      } catch (err: any) {
        setError(err?.response?.data?.error || '대화방 초대 정보를 찾을 수 없습니다.');
      } finally {
        setLoading(false);
      }
    };
    fetchRoom();
  }, [identifier]);

  const handleJoinExistingUser = async () => {
    if (!room) return;
    setJoining(true);
    setError(null);
    try {
      await axios.post(`/rooms/${room.id}/join`);
      navigate(`/chat?roomId=${room.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || '대화방 참여에 실패했습니다.');
    } finally {
      setJoining(false);
    }
  };

  const handleGuestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !room) return;

    setJoining(true);
    setError(null);
    try {
      // 1. Guest login endpoint
      const regRes = await axios.post('/auth/guest');
      const { token: newToken, user: newUser } = regRes.data;
      login(newToken, newUser);

      // Set auth header for subsequent call
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      // 2. Join the room
      await axios.post(`/rooms/${room.id}/join`);

      // 3. Move to chat
      navigate(`/chat?roomId=${room.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || '게스트 참여 중 오류가 발생했습니다.');
    } finally {
      setJoining(false);
    }
  };

  const openInApp = () => {
    if (!room) return;
    window.location.href = `beam://room/${room.id}`;
  };

  return (
    <div className="min-h-screen bg-[#0E1621] text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#17212B] border border-[#242F3D] rounded-3xl p-8 shadow-2xl space-y-6">
        {/* Brand Logo */}
        <div className="flex flex-col items-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#24A1DE] to-[#50B9F7] flex items-center justify-center shadow-lg shadow-[#24A1DE]/30 text-3xl">
            ⚡
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">BEAM Messenger</h1>
          <p className="text-xs text-slate-400">초고속 프라이버시 그룹 대화방</p>
        </div>

        {loading && (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#24A1DE] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">초대 정보 불러오는 중...</p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-950/40 border border-red-500/40 rounded-2xl text-xs text-red-300 text-center">
            {error}
          </div>
        )}

        {room && !loading && (
          <div className="space-y-6">
            {/* Room Card */}
            <div className="bg-[#0E1621] border border-[#242F3D] rounded-2xl p-5 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#24A1DE]/20 text-[#24A1DE] mx-auto flex items-center justify-center text-2xl font-bold">
                {room.roomName.charAt(0)}
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">{room.roomName}</h2>
                {room.handle && (
                  <p className="text-xs text-[#24A1DE] font-mono mt-0.5">{room.handle}</p>
                )}
                <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                  {room.description || '참여자 누구나 자유롭게 소통하는 BEAM 대화방입니다.'}
                </p>
              </div>
              <div className="pt-2 border-t border-[#242F3D]/60 flex items-center justify-center space-x-4 text-xs text-slate-400">
                <span>👥 {room.currentMembers} / {room.maxMembers}명 참여 중</span>
                <span>•</span>
                <span className="text-emerald-400">🟢 실시간 활성</span>
              </div>
            </div>

            {/* Action Buttons */}
            {token && user ? (
              <div className="space-y-3">
                <button
                  onClick={handleJoinExistingUser}
                  disabled={joining}
                  className="w-full py-3.5 bg-[#24A1DE] hover:bg-[#1E88E5] text-white font-bold rounded-2xl transition-all shadow-lg shadow-[#24A1DE]/25 flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {joining ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>💬 대화방 바로 참여하기</span>
                  )}
                </button>
                <button
                  onClick={openInApp}
                  className="w-full py-2.5 bg-[#242F3D] hover:bg-[#2B394A] text-slate-200 text-xs font-semibold rounded-xl transition-colors"
                >
                  📱 BEAM 모바일 앱으로 열기
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleGuestJoin} className="space-y-3">
                  <div className="text-left">
                    <label className="text-[11px] font-semibold text-slate-400 mb-1 block">
                      닉네임 하나로 1초 참여 (가입 불필요)
                    </label>
                    <input
                      type="text"
                      placeholder="대화방에서 사용할 닉네임"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      maxLength={20}
                      required
                      className="w-full px-4 py-3 bg-[#0E1621] border border-[#242F3D] focus:border-[#24A1DE] rounded-xl text-sm text-white placeholder-slate-500 outline-none transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={joining || !guestName.trim()}
                    className="w-full py-3.5 bg-[#24A1DE] hover:bg-[#1E88E5] text-white font-bold rounded-2xl transition-all shadow-lg shadow-[#24A1DE]/25 flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {joining ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <span>⚡ 1초 게스트로 대화 참여하기</span>
                    )}
                  </button>
                </form>

                <div className="flex items-center justify-center space-x-3 text-xs text-slate-400">
                  <button
                    onClick={() => navigate('/login')}
                    className="hover:text-white underline"
                  >
                    기존 계정으로 로그인
                  </button>
                  <span>•</span>
                  <button onClick={openInApp} className="hover:text-white underline">
                    앱으로 열기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
export default JoinPage;
