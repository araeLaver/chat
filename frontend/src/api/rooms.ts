import apiClient from './axios';
import type { ChatRoom, CreateRoomRequest, RoomUser, CatchUpData } from '../types';

function normalizeRoom(r: any): ChatRoom {
  return {
    ...r,
    id: String(r?.id ?? r?.roomId ?? ''),
    name: r?.name ?? r?.roomName ?? '대화방',
    unreadCount: r?.unreadCount ?? 0,
  };
}

export const roomsApi = {
  // 참여 중인 채팅방 목록
  getMyRooms: async (): Promise<ChatRoom[]> => {
    const response = await apiClient.get<any[]>('/api/v1/rooms/my-rooms');
    return Array.isArray(response.data) ? response.data.map(normalizeRoom) : [];
  },

  // 채팅방 검색
  searchRooms: async (query: string): Promise<ChatRoom[]> => {
    const response = await apiClient.get<any[]>('/api/v1/rooms/search', {
      params: { keyword: query },
    });
    return Array.isArray(response.data) ? response.data.map(normalizeRoom) : [];
  },

  // 채팅방 상세 정보
  getRoom: async (roomId: string): Promise<ChatRoom> => {
    const response = await apiClient.get<any>(`/api/v1/rooms/${roomId}`);
    return normalizeRoom(response.data);
  },

  // 채팅방 생성
  createRoom: async (data: CreateRoomRequest): Promise<ChatRoom> => {
    const response = await apiClient.post<any>('/api/v1/rooms', data);
    return normalizeRoom(response.data);
  },

  // 채팅방 수정
  updateRoom: async (roomId: string, data: Partial<CreateRoomRequest>): Promise<ChatRoom> => {
    const response = await apiClient.put<ChatRoom>(`/api/rooms/${roomId}`, data);
    return response.data;
  },

  // 채팅방 나가기
  leaveRoom: async (roomId: string): Promise<void> => {
    await apiClient.post(`/api/rooms/${roomId}/leave`);
  },

  // 채팅방 삭제 (방장만)
  deleteRoom: async (roomId: string): Promise<void> => {
    await apiClient.delete(`/api/rooms/${roomId}`);
  },

  // 멤버 추가
  addMember: async (roomId: string, userId: number): Promise<void> => {
    await apiClient.post(`/api/rooms/${roomId}/members`, { userId });
  },

  // 멤버 제거
  removeMember: async (roomId: string, userId: number): Promise<void> => {
    await apiClient.delete(`/api/rooms/${roomId}/members/${userId}`);
  },

  // 멤버 목록
  getMembers: async (roomId: string): Promise<RoomUser[]> => {
    const response = await apiClient.get<RoomUser[]>(`/api/v1/rooms/${roomId}/members`);
    return response.data;
  },

  // 공개방 / 채널 즉시 참여 (구독)
  joinRoom: async (roomId: number | string): Promise<void> => {
    await apiClient.post(`/api/v1/rooms/${roomId}/join`);
  },

  // 저장된 메시지 (Saved Messages - 개인 클라우드 보관함) 조회/자동생성
  getSavedMessagesRoom: async (): Promise<ChatRoom> => {
    const response = await apiClient.get<ChatRoom>('/api/v1/rooms/saved-messages');
    return response.data;
  },

  // 메시지 실시간 수정
  editMessage: async (roomId: number | string, messageId: number, content: string): Promise<void> => {
    await apiClient.put(`/api/v1/rooms/${roomId}/messages/${messageId}`, { content });
  },

  // 양방향 메시지 완전 회수 (Delete for Everyone)
  deleteMessageForEveryone: async (roomId: number | string, messageId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/rooms/${roomId}/messages/${messageId}`);
  },

  // 단톡방 3초 AI 캐치업 요약 조회
  getCatchUp: async (roomId: number | string): Promise<CatchUpData> => {
    const response = await apiClient.get<CatchUpData>(`/api/v1/rooms/${roomId}/catchup`);
    return response.data;
  },
};
