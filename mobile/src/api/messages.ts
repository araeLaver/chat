import apiClient from './axios';
import type {ChatMessage} from '../types';

export function normalizeMessage(raw: any, fallbackRoomId?: string): ChatMessage & {isMine?: boolean} {
  return {
    id: raw?.id ?? raw?.messageId,
    type:
      raw?.type ||
      (raw?.messageType === 'SYSTEM'
        ? 'system'
        : raw?.messageType === 'IMAGE'
        ? 'image'
        : raw?.messageType === 'FILE'
        ? 'file'
        : 'message'),
    sender: String(raw?.sender ?? raw?.senderName ?? raw?.username ?? '사용자'),
    userId: raw?.userId ?? raw?.senderId,
    content: String(raw?.content ?? ''),
    timestamp: raw?.timestamp ?? raw?.createdAt ?? new Date().toISOString(),
    roomId: String(raw?.roomId ?? fallbackRoomId ?? ''),
    fileUrl: raw?.fileUrl ?? undefined,
    fileName: raw?.fileName ?? undefined,
    fileSize: raw?.fileSize ?? undefined,
    mimeType: raw?.mimeType ?? undefined,
    isRead: Boolean(raw?.isRead),
    isMine: typeof raw?.isMine === 'boolean' ? raw.isMine : undefined,
  };
}

export const messagesApi = {
  getMessages: async (
    roomId: string,
    page: number = 0,
    size: number = 50,
  ): Promise<Array<ChatMessage & {isMine?: boolean}>> => {
    const response = await apiClient.get<any>(
      `/api/v1/rooms/${roomId}/messages`,
      {
        params: {page, size},
      },
    );
    const data = response.data;
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.messages)
      ? data.messages
      : Array.isArray(data?.content)
      ? data.content
      : [];
    return list.map((item: any) => normalizeMessage(item, roomId));
  },

  sendMessage: async (
    roomId: string,
    content: string,
  ): Promise<ChatMessage & {isMine?: boolean}> => {
    const response = await apiClient.post<any>(
      `/api/v1/rooms/${roomId}/messages`,
      {content},
    );
    return normalizeMessage(
      {...response.data, content: response.data?.content ?? content, isMine: true},
      roomId,
    );
  },

  searchMessages: async (
    roomId: string,
    keyword: string,
  ): Promise<ChatMessage[]> => {
    const response = await apiClient.get<any>(
      `/api/v1/rooms/${roomId}/messages/search`,
      {
        params: {keyword},
      },
    );
    const list = Array.isArray(response.data) ? response.data : [];
    return list.map((item: any) => normalizeMessage(item, roomId));
  },

  deleteMessage: async (roomId: string, messageId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/rooms/${roomId}/messages/${messageId}`);
  },
};

export default messagesApi;
