import apiClient from './axios';
import type {ChatRoom, CreateRoomRequest, RoomListResponse, CatchUpData} from '../types';

export const roomsApi = {
  getRooms: async (): Promise<RoomListResponse> => {
    const response = await apiClient.get<RoomListResponse>('/api/v1/rooms');
    return response.data;
  },

  getRoom: async (roomId: string): Promise<ChatRoom> => {
    const response = await apiClient.get<ChatRoom>(`/api/v1/rooms/${roomId}`);
    return response.data;
  },

  createRoom: async (data: CreateRoomRequest): Promise<ChatRoom> => {
    const response = await apiClient.post<ChatRoom>('/api/v1/rooms', data);
    return response.data;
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
};

export default roomsApi;
