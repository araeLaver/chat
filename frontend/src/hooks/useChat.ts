import { useCallback, useEffect, useRef } from 'react';
import { useChatStore } from '../stores/chatStore';
import { useRoomStore } from '../stores/roomStore';
import { useAuthStore } from '../stores/authStore';
import { useWebSocket } from './useWebSocket';
import { messagesApi, filesApi, apiClient } from '../api';
import type { ChatMessage } from '../types';

export function useChat(roomId?: string) {
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const {
    messages,
    typingUsers,
    isConnected,
    addMessage,
    setMessages,
  } = useChatStore();

  const { currentRoom, resetUnread } = useRoomStore();
  const currentUser = useAuthStore((s) => s.user);

  const {
    sendMessage: wsSendMessage,
    sendFileMessage: wsSendFileMessage,
    sendTyping,
    joinRoom,
    leaveRoom,
    markAsRead,
    requestHistory,
  } = useWebSocket();

  // 현재 방의 메시지 목록
  const roomMessages = roomId ? messages.get(roomId) || [] : [];

  // 현재 방의 타이핑 사용자
  const roomTypingUsers = roomId ? typingUsers.get(roomId) || [] : [];

  const fetchRestHistory = useCallback(async (targetRoomId: string) => {
    try {
      const res = await apiClient.get<any[]>(`/api/v1/rooms/${targetRoomId}/messages`);
      if (Array.isArray(res.data)) {
        const mapped: ChatMessage[] = res.data.map((m: any) => ({
          id: m.id,
          type: (m.messageType || 'message').toLowerCase(),
          sender: m.senderName || m.sender || 'Unknown',
          content: m.content || '',
          timestamp: m.timestamp || new Date().toISOString(),
          roomId: targetRoomId,
          userId: m.senderId,
          editedAt: m.editedAt,
          isSilent: Boolean(m.isSilent),
          isViewOnce: Boolean(m.isViewOnce),
          isDeleted: Boolean(m.isDeleted),
        }));
        setMessages(targetRoomId, mapped);
      }
    } catch {
      // Fallback to WebSocket history
    }
  }, [setMessages]);

  // 방 입장 시 히스토리 로드 (REST 영속 히스토리 + WebSocket 실시간 구독)
  useEffect(() => {
    if (roomId) {
      fetchRestHistory(roomId);
      resetUnread(roomId);
    }
    if (roomId && isConnected) {
      joinRoom(roomId);
      requestHistory(roomId);
      markAsRead(roomId);
    }

    return () => {
      if (roomId && isConnected) {
        leaveRoom(roomId);
      }
    };
  }, [roomId, isConnected, joinRoom, leaveRoom, requestHistory, markAsRead, resetUnread, fetchRestHistory]);

  // 메시지 전송 (REST 영속 저장 + 즉시 UI 반영 + WebSocket 브로드캐스트)
  const sendMessage = useCallback(async (content: string, options?: {
    ttlSeconds?: number;
    replyToId?: number;
    mentions?: string[];
    isSilent?: boolean;
    scheduledAt?: string;
    isViewOnce?: boolean;
  }) => {
    const trimmed = content.trim();
    if (!roomId || !trimmed) return;

    try {
      const res = await apiClient.post<any>(`/api/v1/rooms/${roomId}/messages`, {
        content: trimmed,
        messageType: 'TEXT',
        isSilent: options?.isSilent || false,
        isViewOnce: options?.isViewOnce || false,
        scheduledAt: options?.scheduledAt || undefined,
      });

      const data = res.data || {};
      if (data.status !== 'SCHEDULED') {
        const createdMsg: ChatMessage = {
          id: data.messageId || Date.now(),
          type: 'message',
          sender: currentUser?.username || '나',
          content: data.content || trimmed,
          timestamp: data.timestamp || new Date().toISOString(),
          roomId,
          userId: currentUser?.id,
          isSilent: Boolean(data.isSilent ?? options?.isSilent),
          isViewOnce: Boolean(data.isViewOnce ?? options?.isViewOnce),
        };
        addMessage(roomId, createdMsg);
      }
    } catch {
      // 오프라인 또는 REST 실패 시 WebSocket/오프라인 큐 폴백
      wsSendMessage(trimmed, roomId, options);
    }

    // 타이핑 상태 해제
    if (isTypingRef.current) {
      sendTyping(roomId, false);
      isTypingRef.current = false;
    }
  }, [roomId, wsSendMessage, sendTyping, addMessage, currentUser]);

  // 파일 업로드 및 전송
  const sendFile = useCallback(async (file: File) => {
    if (!roomId) return;

    try {
      const uploadedFile = await filesApi.upload(file, roomId);
      wsSendFileMessage(roomId, {
        fileName: uploadedFile.originalName,
        fileUrl: uploadedFile.url,
        fileSize: uploadedFile.size,
        mimeType: uploadedFile.contentType,
      });
    } catch (error) {
      console.error('Failed to upload file:', error);
      throw error;
    }
  }, [roomId, wsSendFileMessage]);

  // 타이핑 표시 (디바운스)
  const handleTyping = useCallback(() => {
    if (!roomId) return;

    // 타이핑 시작
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      sendTyping(roomId, true);
    }

    // 기존 타임아웃 취소
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // 2초 후 타이핑 중지
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        sendTyping(roomId, false);
      }
    }, 2000);
  }, [roomId, sendTyping]);

  // 리액션 토글
  const toggleReaction = useCallback(async (messageId: number, emoji: string) => {
    try {
      await messagesApi.toggleReaction(messageId, emoji, 'ROOM');
    } catch (error) {
      console.error('Failed to toggle reaction:', error);
      throw error;
    }
  }, []);

  // 메시지 히스토리 로드 (페이징)
  const loadMoreMessages = useCallback(async (page: number) => {
    if (!roomId) return null;

    try {
      const response = await messagesApi.getRoomMessages(roomId, page);
      return response;
    } catch (error) {
      console.error('Failed to load messages:', error);
      throw error;
    }
  }, [roomId]);

  // 정리
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    messages: roomMessages,
    typingUsers: roomTypingUsers,
    isConnected,
    currentRoom,
    sendMessage,
    sendFile,
    handleTyping,
    toggleReaction,
    loadMoreMessages,
    reloadHistory: () => roomId && requestHistory(roomId),
    markAsRead: () => roomId && markAsRead(roomId),
  };
}
