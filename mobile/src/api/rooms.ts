import apiClient from './axios';
import type {ChatRoom, CreateRoomRequest, RoomListResponse, CatchUpData} from '../types';

function normalizeRoom(raw: any): ChatRoom {
  if (!raw) return raw;
  return {
    ...raw,
    id: String(raw.id ?? raw.roomId ?? ''),
    roomId: raw.roomId ?? raw.id,
    name: raw.name ?? raw.roomName ?? '대화방',
    roomName: raw.roomName ?? raw.name ?? '대화방',
    memberCount: raw.memberCount ?? raw.currentMembers ?? 1,
    unreadCount: raw.unreadCount ?? 0,
  };
}

export const roomsApi = {
  getRooms: async (): Promise<RoomListResponse> => {
    const response = await apiClient.get<any>('/api/v1/rooms/my-rooms');
    const data = response.data;
    const rawList = Array.isArray(data) ? data : data?.rooms || [];
    return {
      rooms: rawList.map(normalizeRoom),
      totalCount: data?.totalCount ?? rawList.length,
    };
  },

  getRoom: async (roomId: string): Promise<ChatRoom> => {
    const response = await apiClient.get<any>(`/api/v1/rooms/${roomId}`);
    return normalizeRoom(response.data);
  },

  createRoom: async (data: CreateRoomRequest): Promise<ChatRoom> => {
    const response = await apiClient.post<any>('/api/v1/rooms', data);
    return normalizeRoom(response.data);
  },

  joinRoom: async (roomId: string): Promise<void> => {
    await apiClient.post(`/api/v1/rooms/${roomId}/join`);
  },

  leaveRoom: async (roomId: string): Promise<void> => {
    await apiClient.post(`/api/v1/rooms/${roomId}/leave`);
  },

  deleteRoom: async (roomId: string): Promise<void> => {
    await apiClient.delete(`/api/v1/rooms/${roomId}`);
  },

  getSavedMessagesRoom: async (): Promise<ChatRoom> => {
    const response = await apiClient.get<ChatRoom>('/api/v1/rooms/saved-messages');
    return response.data;
  },

  editMessage: async (roomId: string, messageId: number, content: string): Promise<void> => {
    await apiClient.put(`/api/v1/rooms/${roomId}/messages/${messageId}`, {content});
  },

  deleteMessageForEveryone: async (roomId: string, messageId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/rooms/${roomId}/messages/${messageId}`);
  },

  getCatchUp: async (roomId: string | number): Promise<CatchUpData> => {
    const response = await apiClient.get<CatchUpData>(`/api/v1/rooms/${roomId}/catchup`);
    return response.data;
  },

  getAiDigest: async (roomId: string | number): Promise<any> => {
    const response = await apiClient.get(`/api/v1/rooms/${roomId}/ai-digest`);
    return response.data;
  },

  burnMessage: async (roomId: string | number, messageId: number): Promise<void> => {
    await apiClient.post(`/api/v1/rooms/${roomId}/messages/${messageId}/burn`);
  },

  toggleReaction: async (messageId: number, emoji: string): Promise<any> => {
    const response = await apiClient.post('/api/v1/reactions/toggle', {
      messageId,
      messageType: 'GROUP',
      emoji,
    });
    return response.data;
  },

  toggleStar: async (messageId: number, roomId: string, note: string): Promise<any> => {
    const response = await apiClient.post('/api/v1/stars/toggle', {
      messageId,
      messageType: 'GROUP',
      roomId: String(roomId),
      note,
    });
    return response.data;
  },

  getMyStars: async (): Promise<any[]> => {
    const response = await apiClient.get('/api/v1/stars/my?page=0&size=50');
    return response.data?.starredMessages || [];
  },

  pinMessage: async (messageId: number, roomId: string, note: string): Promise<any> => {
    const response = await apiClient.post('/api/v1/pins', {
      messageId,
      messageType: 'GROUP',
      contextType: 'ROOM',
      contextId: String(roomId),
      note,
    });
    return response.data;
  },

  getPinnedMessages: async (roomId: string | number): Promise<any[]> => {
    const response = await apiClient.get(`/api/v1/pins/ROOM/${roomId}`);
    return response.data?.pinnedMessages || [];
  },
};

export default roomsApi;
