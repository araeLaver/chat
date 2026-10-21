/**
 * WebRTC P2P Direct File Beam Manager
 * Enables direct device-to-device file transfer of unlimited size with 0 server storage cost.
 */

export interface P2PFileMetadata {
  fileId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  senderName: string;
  senderId?: number;
}

export interface P2PTransferProgress {
  fileId: string;
  transferredBytes: number;
  totalBytes: number;
  progressPercent: number;
  speedMBs: number;
  status: 'idle' | 'connecting' | 'transferring' | 'completed' | 'error';
  errorMessage?: string;
}

const CHUNK_SIZE = 64 * 1024; // 64KB per chunk
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

class WebRTCFileTransferManager {
  private activeFiles = new Map<string, File>();
  private peerConnections = new Map<string, RTCPeerConnection>();
  private dataChannels = new Map<string, RTCDataChannel>();
  private progressListeners = new Map<string, (progress: P2PTransferProgress) => void>();
  private incomingBuffers = new Map<string, { chunks: ArrayBuffer[]; receivedBytes: number; metadata: P2PFileMetadata; startTime: number }>();
  private sendSignalCallback: ((signalData: any) => void) | null = null;

  public setSignalingCallback(callback: (signalData: any) => void) {
    this.sendSignalCallback = callback;
  }

  public registerFile(file: File): P2PFileMetadata {
    const fileId = `beam_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    this.activeFiles.set(fileId, file);
    return {
      fileId,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || 'application/octet-stream',
      senderName: 'Me',
    };
  }

  public onProgress(fileId: string, listener: (progress: P2PTransferProgress) => void) {
    this.progressListeners.set(fileId, listener);
  }

  private emitProgress(fileId: string, update: Partial<P2PTransferProgress>) {
    const listener = this.progressListeners.get(fileId);
    if (listener) {
      listener({
        fileId,
        transferredBytes: 0,
        totalBytes: 0,
        progressPercent: 0,
        speedMBs: 0,
        status: 'idle',
        ...update,
      });
    }
  }

  // --- Receiver Initiates Download ---
  public async requestDownload(fileMetadata: P2PFileMetadata, targetRoomId: string) {
    const { fileId } = fileMetadata;
    this.emitProgress(fileId, {
      status: 'connecting',
      totalBytes: fileMetadata.fileSize,
      transferredBytes: 0,
      progressPercent: 0,
    });

    this.incomingBuffers.set(fileId, {
      chunks: [],
      receivedBytes: 0,
      metadata: fileMetadata,
      startTime: Date.now(),
    });

    const pc = new RTCPeerConnection(ICE_SERVERS);
    this.peerConnections.set(fileId, pc);

    pc.onicecandidate = (event) => {
      if (event.candidate && this.sendSignalCallback) {
        this.sendSignalCallback({
          action: 'ICE_CANDIDATE',
          fileId,
          candidate: event.candidate,
          roomId: targetRoomId,
        });
      }
    };

    pc.ondatachannel = (event) => {
      const channel = event.channel;
      channel.binaryType = 'arraybuffer';
      this.dataChannels.set(fileId, channel);

      channel.onopen = () => {
        this.emitProgress(fileId, { status: 'transferring' });
      };

      channel.onmessage = (msgEvent) => {
        this.handleIncomingChunk(fileId, msgEvent.data);
      };

      channel.onerror = () => {
        this.emitProgress(fileId, { status: 'error', errorMessage: '데이터 채널 오류가 발생했습니다.' });
      };
    };

    // Broadcast request to sender via signaling
    if (this.sendSignalCallback) {
      this.sendSignalCallback({
        action: 'REQUEST_DOWNLOAD',
        fileId,
        roomId: targetRoomId,
      });
    }
  }

  // --- Sender Receives REQUEST_DOWNLOAD ---
  public async handleDownloadRequest(fileId: string, targetRoomId: string) {
    const file = this.activeFiles.get(fileId);
    if (!file) return;

    this.emitProgress(fileId, {
      status: 'connecting',
      totalBytes: file.size,
      transferredBytes: 0,
      progressPercent: 0,
    });

    const pc = new RTCPeerConnection(ICE_SERVERS);
    this.peerConnections.set(fileId, pc);

    pc.onicecandidate = (event) => {
      if (event.candidate && this.sendSignalCallback) {
        this.sendSignalCallback({
          action: 'ICE_CANDIDATE',
          fileId,
          candidate: event.candidate,
          roomId: targetRoomId,
        });
      }
    };

    const channel = pc.createDataChannel(`beam-channel-${fileId}`);
    channel.binaryType = 'arraybuffer';
    this.dataChannels.set(fileId, channel);

    channel.onopen = () => {
      this.emitProgress(fileId, { status: 'transferring' });
      this.sendFileChunks(fileId, file, channel);
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    if (this.sendSignalCallback) {
      this.sendSignalCallback({
        action: 'OFFER',
        fileId,
        offer,
        roomId: targetRoomId,
      });
    }
  }

  // --- Receiver Receives OFFER ---
  public async handleOffer(fileId: string, offer: RTCSessionDescriptionInit, targetRoomId: string) {
    let pc = this.peerConnections.get(fileId);
    if (!pc) {
      pc = new RTCPeerConnection(ICE_SERVERS);
      this.peerConnections.set(fileId, pc);
    }

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    if (this.sendSignalCallback) {
      this.sendSignalCallback({
        action: 'ANSWER',
        fileId,
        answer,
        roomId: targetRoomId,
      });
    }
  }

  // --- Sender Receives ANSWER ---
  public async handleAnswer(fileId: string, answer: RTCSessionDescriptionInit) {
    const pc = this.peerConnections.get(fileId);
    if (pc && pc.signalingState !== 'stable') {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  // --- Handling ICE Candidates ---
  public async handleIceCandidate(fileId: string, candidate: RTCIceCandidateInit) {
    const pc = this.peerConnections.get(fileId);
    if (pc) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        // Safe ignore
      }
    }
  }

  // --- Sender sends binary chunks with backpressure ---
  private async sendFileChunks(fileId: string, file: File, channel: RTCDataChannel) {
    const buffer = await file.arrayBuffer();
    const totalBytes = buffer.byteLength;
    let offset = 0;
    const startTime = Date.now();

    const sendNextChunk = () => {
      while (offset < totalBytes) {
        if (channel.bufferedAmount > 1024 * 1024) {
          // Pause if buffer is full, wait for buffer low event
          channel.onbufferedamountlow = () => {
            channel.onbufferedamountlow = null;
            sendNextChunk();
          };
          return;
        }

        const chunk = buffer.slice(offset, offset + CHUNK_SIZE);
        channel.send(chunk);
        offset += chunk.byteLength;

        const elapsedSec = Math.max(0.001, (Date.now() - startTime) / 1000);
        const speedMBs = +(offset / (1024 * 1024 * elapsedSec)).toFixed(2);
        const percent = Math.min(100, Math.round((offset / totalBytes) * 100));

        this.emitProgress(fileId, {
          status: 'transferring',
          transferredBytes: offset,
          totalBytes,
          progressPercent: percent,
          speedMBs,
        });
      }

      // Done sending! Send EOF signal
      channel.send(JSON.stringify({ type: 'BEAM_EOF' }));
      this.emitProgress(fileId, {
        status: 'completed',
        transferredBytes: totalBytes,
        totalBytes,
        progressPercent: 100,
      });
    };

    sendNextChunk();
  }

  // --- Receiver handles binary chunks ---
  private handleIncomingChunk(fileId: string, data: any) {
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        if (parsed.type === 'BEAM_EOF') {
          this.finishDownload(fileId);
          return;
        }
      } catch {
        // Binary packet
      }
    }

    const state = this.incomingBuffers.get(fileId);
    if (!state) return;

    if (data instanceof ArrayBuffer) {
      state.chunks.push(data);
      state.receivedBytes += data.byteLength;

      const elapsedSec = Math.max(0.001, (Date.now() - state.startTime) / 1000);
      const speedMBs = +(state.receivedBytes / (1024 * 1024 * elapsedSec)).toFixed(2);
      const percent = Math.min(100, Math.round((state.receivedBytes / state.metadata.fileSize) * 100));

      this.emitProgress(fileId, {
        status: 'transferring',
        transferredBytes: state.receivedBytes,
        totalBytes: state.metadata.fileSize,
        progressPercent: percent,
        speedMBs,
      });

      if (state.receivedBytes >= state.metadata.fileSize) {
        this.finishDownload(fileId);
      }
    }
  }

  private finishDownload(fileId: string) {
    const state = this.incomingBuffers.get(fileId);
    if (!state) return;

    const blob = new Blob(state.chunks, { type: state.metadata.fileType });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = state.metadata.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.emitProgress(fileId, {
      status: 'completed',
      transferredBytes: state.metadata.fileSize,
      totalBytes: state.metadata.fileSize,
      progressPercent: 100,
    });
  }
}

export const webrtcTransferManager = new WebRTCFileTransferManager();
