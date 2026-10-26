/**
 * WebRTC Voice & Video Call Manager for BEAM Messenger
 * Supports 1:1 and room-based Voice Calls, Video Calls, and Screen Sharing.
 */

export type CallType = 'VOICE' | 'VIDEO';
export type CallStatus = 'IDLE' | 'CALLING' | 'INCOMING' | 'CONNECTED' | 'ENDED';

export interface CallSession {
  roomId: string;
  callType: CallType;
  status: CallStatus;
  callerName: string;
  isCaller: boolean;
  durationSeconds: number;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

class WebRTCCallManager {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;

  private currentSession: CallSession = {
    roomId: '',
    callType: 'VOICE',
    status: 'IDLE',
    callerName: '',
    isCaller: false,
    durationSeconds: 0,
    isMuted: false,
    isVideoOff: false,
    isScreenSharing: false,
  };

  private timerInterval: any = null;
  private stateListeners: Set<(session: CallSession) => void> = new Set();
  private streamListeners: Set<(local: MediaStream | null, remote: MediaStream | null) => void> = new Set();
  private sendSignalCallback: ((data: any) => void) | null = null;

  public setSignalingCallback(cb: (data: any) => void) {
    this.sendSignalCallback = cb;
  }

  public subscribe(listener: (session: CallSession) => void) {
    this.stateListeners.add(listener);
    listener({ ...this.currentSession });
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeStreams(listener: (local: MediaStream | null, remote: MediaStream | null) => void) {
    this.streamListeners.add(listener);
    listener(this.localStream, this.remoteStream);
    return () => {
      this.streamListeners.delete(listener);
    };
  }

  private notify() {
    const copy = { ...this.currentSession };
    this.stateListeners.forEach((l) => l(copy));
    this.streamListeners.forEach((l) => l(this.localStream, this.remoteStream));
  }

  private startTimer() {
    this.stopTimer();
    this.currentSession.durationSeconds = 0;
    this.timerInterval = setInterval(() => {
      this.currentSession.durationSeconds += 1;
      this.notify();
    }, 1000);
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  // --- Start Outgoing Call ---
  public async startCall(callType: CallType, roomId: string, callerName: string) {
    this.currentSession = {
      roomId,
      callType,
      status: 'CALLING',
      callerName: '나',
      isCaller: true,
      durationSeconds: 0,
      isMuted: false,
      isVideoOff: callType === 'VOICE',
      isScreenSharing: false,
    };
    this.notify();

    try {
      this.localStream = await this.acquireUserMedia(callType === 'VIDEO');
    } catch {
      // Audio-only fallback
      try {
        this.localStream = await this.acquireUserMedia(false);
        this.currentSession.callType = 'VOICE';
        this.currentSession.isVideoOff = true;
      } catch (e) {
        console.warn('Microphone not accessible', e);
      }
    }

    this.initPeerConnection(roomId);

    if (this.pc && this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        this.pc?.addTrack(track, this.localStream!);
      });
    }

    if (this.pc) {
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);

      if (this.sendSignalCallback) {
        this.sendSignalCallback({
          action: 'CALL_OFFER',
          callType,
          callerName,
          roomId,
          offer,
        });
      }
    }
  }

  // --- Handle Incoming Call Offer ---
  public async handleCallOffer(signal: any) {
    if (this.currentSession.status !== 'IDLE') {
      // Busy
      if (this.sendSignalCallback) {
        this.sendSignalCallback({
          action: 'CALL_REJECT',
          roomId: signal.roomId,
          reason: 'BUSY',
        });
      }
      return;
    }

    this.currentSession = {
      roomId: signal.roomId,
      callType: signal.callType || 'VOICE',
      status: 'INCOMING',
      callerName: signal.callerName || '상대방',
      isCaller: false,
      durationSeconds: 0,
      isMuted: false,
      isVideoOff: signal.callType === 'VOICE',
      isScreenSharing: false,
    };
    this.notify();

    this.initPeerConnection(signal.roomId);

    if (this.pc && signal.offer) {
      await this.pc.setRemoteDescription(new RTCSessionDescription(signal.offer));
    }
  }

  // --- Accept Incoming Call ---
  public async acceptCall() {
    if (this.currentSession.status !== 'INCOMING' || !this.pc) return;

    try {
      this.localStream = await this.acquireUserMedia(this.currentSession.callType === 'VIDEO');
    } catch {
      try {
        this.localStream = await this.acquireUserMedia(false);
      } catch (e) {
        console.warn('Audio fallback error', e);
      }
    }

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        this.pc?.addTrack(track, this.localStream!);
      });
    }

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);

    this.currentSession.status = 'CONNECTED';
    this.startTimer();
    this.notify();

    if (this.sendSignalCallback) {
      this.sendSignalCallback({
        action: 'CALL_ANSWER',
        roomId: this.currentSession.roomId,
        answer,
      });
    }
  }

  // --- Reject Incoming Call ---
  public rejectCall(reason: string = 'DECLINED') {
    if (this.sendSignalCallback && this.currentSession.roomId) {
      this.sendSignalCallback({
        action: 'CALL_REJECT',
        roomId: this.currentSession.roomId,
        reason,
      });
    }
    this.endCall();
  }

  // --- Handle Answer ---
  public async handleCallAnswer(signal: any) {
    if (this.pc && signal.answer) {
      await this.pc.setRemoteDescription(new RTCSessionDescription(signal.answer));
      this.currentSession.status = 'CONNECTED';
      this.startTimer();
      this.notify();
    }
  }

  // --- Handle Ice Candidate ---
  public async handleIceCandidate(signal: any) {
    if (this.pc && signal.candidate) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      } catch (e) {
        // Safe ignore
      }
    }
  }

  // --- End / Hangup Call ---
  public endCall() {
    this.stopTimer();

    if (this.sendSignalCallback && this.currentSession.roomId && this.currentSession.status !== 'IDLE') {
      this.sendSignalCallback({
        action: 'CALL_END',
        roomId: this.currentSession.roomId,
      });
    }

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    this.remoteStream = null;

    this.currentSession = {
      roomId: '',
      callType: 'VOICE',
      status: 'IDLE',
      callerName: '',
      isCaller: false,
      durationSeconds: 0,
      isMuted: false,
      isVideoOff: false,
      isScreenSharing: false,
    };
    this.notify();
  }

  // --- Toggle Mic ---
  public toggleMute() {
    if (!this.localStream) return;
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      this.currentSession.isMuted = !audioTrack.enabled;
      this.notify();
    }
  }

  // --- Toggle Video Camera ---
  public async toggleVideo() {
    if (!this.localStream) return;
    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      this.currentSession.isVideoOff = !videoTrack.enabled;
      this.notify();
    } else {
      // Turn camera on if absent
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const newTrack = stream.getVideoTracks()[0];
        if (newTrack && this.pc) {
          this.localStream.addTrack(newTrack);
          this.pc.addTrack(newTrack, this.localStream);
          this.currentSession.isVideoOff = false;
          this.currentSession.callType = 'VIDEO';
          this.notify();
        }
      } catch (e) {
        console.warn('Camera cannot be activated', e);
      }
    }
  }

  // --- Screen Sharing ---
  public async toggleScreenShare() {
    if (this.currentSession.isScreenSharing) {
      if (this.screenStream) {
        this.screenStream.getTracks().forEach((t) => t.stop());
        this.screenStream = null;
      }
      this.currentSession.isScreenSharing = false;
      this.notify();
    } else {
      try {
        this.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = this.screenStream.getVideoTracks()[0];
        if (screenTrack && this.pc) {
          const sender = this.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          } else {
            this.pc.addTrack(screenTrack, this.screenStream);
          }
          screenTrack.onended = () => {
            this.toggleScreenShare();
          };
          this.currentSession.isScreenSharing = true;
          this.notify();
        }
      } catch (e) {
        console.warn('Screen share cancelled or failed', e);
      }
    }
  }

  private initPeerConnection(roomId: string) {
    if (this.pc) {
      this.pc.close();
    }
    this.pc = new RTCPeerConnection(ICE_SERVERS);

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.sendSignalCallback) {
        this.sendSignalCallback({
          action: 'CALL_ICE',
          candidate: event.candidate,
          roomId,
        });
      }
    };

    this.pc.ontrack = (event) => {
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
      }
      event.streams[0]?.getTracks().forEach((track) => {
        this.remoteStream?.addTrack(track);
      });
      this.notify();
    };

    this.pc.onconnectionstatechange = () => {
      if (this.pc?.connectionState === 'disconnected' || this.pc?.connectionState === 'failed') {
        this.endCall();
      }
    };
  }

  private async acquireUserMedia(video: boolean): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('WebRTC mediaDevices not supported');
    }
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: video ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
  }
}

export const webrtcCallManager = new WebRTCCallManager();
