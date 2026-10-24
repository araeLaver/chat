import React, { useEffect, useRef, useState } from 'react';
import { webrtcCallManager, type CallSession } from '../../utils/webrtcCallManager';

export const CallModal: React.FC = () => {
  const [session, setSession] = useState<CallSession>({
    roomId: '',
    callType: 'VOICE',
    status: 'IDLE',
    callerName: '',
    isCaller: false,
    durationSeconds: 0,
    isMuted: false,
    isVideoOff: false,
    isScreenSharing: false,
  });

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const unsubSession = webrtcCallManager.subscribe((newSession) => {
      setSession(newSession);
    });

    const unsubStreams = webrtcCallManager.subscribeStreams((local, remote) => {
      if (localVideoRef.current && local) {
        localVideoRef.current.srcObject = local;
      }
      if (remoteVideoRef.current && remote) {
        remoteVideoRef.current.srcObject = remote;
      }
    });

    return () => {
      unsubSession();
      unsubStreams();
    };
  }, []);

  if (session.status === 'IDLE') {
    return null;
  }

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- 1. Incoming Call Ringing Overlay ---
  if (session.status === 'INCOMING') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
        <div className="w-full max-w-sm bg-[#17212b] border border-[#24A1DE]/40 rounded-3xl p-6 shadow-2xl text-center space-y-6">
          <div className="relative inline-block mx-auto">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#24A1DE] to-cyan-400 p-1 animate-pulse">
              <div className="w-full h-full rounded-full bg-[#0e1621] flex items-center justify-center text-4xl">
                {session.callType === 'VIDEO' ? '📹' : '📞'}
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-cyan-500 text-white text-[11px] font-bold uppercase tracking-wider">
              {session.callType}
            </span>
          </div>

          <div>
            <h3 className="text-xl font-bold text-white mb-1">{session.callerName}</h3>
            <p className="text-sm text-gray-400">
              {session.callType === 'VIDEO' ? '페이스 라이브 영상통화 요청...' : '보이스 라이브 음성통화 요청...'}
            </p>
          </div>

          {/* Action Buttons: Accept or Reject */}
          <div className="flex items-center justify-center gap-6 pt-2">
            <button
              onClick={() => webrtcCallManager.rejectCall()}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-red-500/30 transition-transform active:scale-90">
                ✕
              </div>
              <span className="text-xs text-gray-300 group-hover:text-white">거절</span>
            </button>

            <button
              onClick={() => webrtcCallManager.acceptCall()}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-emerald-500/30 transition-transform active:scale-90 animate-bounce">
                ✓
              </div>
              <span className="text-xs text-emerald-400 font-bold group-hover:text-emerald-300">수락</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- 2. Connected or Calling Active View ---
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl h-[82vh] bg-[#0e1621] border border-gray-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col justify-between">
        {/* Top Header */}
        <div className="p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#24A1DE]/20 border border-[#24A1DE]/40 flex items-center justify-center text-xl text-white">
              {session.callType === 'VIDEO' ? '📹' : '📞'}
            </div>
            <div>
              <h4 className="text-base font-bold text-white leading-tight">
                {session.callerName}
              </h4>
              <p className="text-xs text-cyan-400 font-mono">
                {session.status === 'CONNECTED'
                  ? `통화 중 • ${formatTimer(session.durationSeconds)}`
                  : '상대방의 응답을 기다리는 중...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-gray-800/80 border border-gray-700 text-[11px] text-gray-300 font-medium">
              🔒 WebRTC E2EE 암호화
            </span>
          </div>
        </div>

        {/* Center Video / Audio Area */}
        <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-[#17212b]">
          {/* Remote Video */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              session.callType === 'VIDEO' && !session.isVideoOff ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Fallback Pulse Avatar if Audio-only or Video is off */}
          {(session.callType === 'VOICE' || session.isVideoOff) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-[#24A1DE]/15 animate-ping absolute inset-0" />
                <div className="w-32 h-32 rounded-full bg-[#24A1DE]/25 flex items-center justify-center text-6xl border-2 border-[#24A1DE] shadow-2xl relative">
                  🎙️
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-200">
                {session.status === 'CONNECTED' ? '고음질 실시간 보이스 연결됨' : '연결 중...'}
              </p>
            </div>
          )}

          {/* Local Video Thumbnail (PIP) */}
          {session.callType === 'VIDEO' && (
            <div className="absolute bottom-4 right-4 w-36 h-48 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-black">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-1 left-2 text-[10px] text-white/80 font-medium bg-black/50 px-1.5 py-0.5 rounded">
                나
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <div className="p-5 bg-gradient-to-t from-black/90 via-[#0e1621] to-transparent flex items-center justify-center gap-4 z-10">
          {/* Mic Mute Toggle */}
          <button
            onClick={() => webrtcCallManager.toggleMute()}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
              session.isMuted
                ? 'bg-amber-500/20 border border-amber-500 text-amber-300'
                : 'bg-gray-800 hover:bg-gray-700 text-white'
            }`}
            title={session.isMuted ? '음소거 해제' : '음소거'}
          >
            {session.isMuted ? '🔇' : '🎙️'}
          </button>

          {/* Camera Toggle */}
          <button
            onClick={() => webrtcCallManager.toggleVideo()}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
              session.isVideoOff
                ? 'bg-gray-800 text-gray-500'
                : 'bg-[#24A1DE]/20 border border-[#24A1DE] text-[#24A1DE]'
            }`}
            title={session.isVideoOff ? '카메라 켜기' : '카메라 끄기'}
          >
            {session.isVideoOff ? '🚫' : '📹'}
          </button>

          {/* Screen Share Toggle */}
          <button
            onClick={() => webrtcCallManager.toggleScreenShare()}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
              session.isScreenSharing
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
                : 'bg-gray-800 hover:bg-gray-700 text-white'
            }`}
            title={session.isScreenSharing ? '화면 공유 중지' : '화면 공유 시작'}
          >
            🖥️
          </button>

          {/* End Call (Hangup) */}
          <button
            onClick={() => webrtcCallManager.endCall()}
            className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center text-2xl shadow-xl shadow-red-600/30 transition-transform active:scale-95 ml-2"
            title="통화 종료"
          >
            📞
          </button>
        </div>
      </div>
    </div>
  );
};
