import apiClient from './axios';
import type {Friend, FriendRequest, UserSearchResult} from '../types';

function toArray(data: unknown): any[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.friends)) return obj.friends;
    if (Array.isArray(obj.requests)) return obj.requests;
    if (Array.isArray(obj.users)) return obj.users;
    if (Array.isArray(obj.content)) return obj.content;
  }
  return [];
}

export function normalizeFriend(raw: any): Friend {
  const friendId = Number(raw?.friendId ?? raw?.id ?? raw?.userId ?? 0);
  return {
    id: Number(raw?.id ?? friendId),
    friendId,
    username: String(raw?.username ?? 'unknown'),
    displayName: raw?.displayName ?? raw?.username ?? '사용자',
    phoneNumber: raw?.phoneNumber ?? undefined,
    profileImage: raw?.profileImage ?? undefined,
    status: raw?.status ?? 'ACCEPTED',
    createdAt: raw?.friendsSince ?? raw?.createdAt ?? '',
    isOnline: Boolean(raw?.isOnline),
    lastSeenAt: raw?.lastSeen ?? raw?.lastSeenAt ?? undefined,
  };
}

export function normalizeFriendRequest(raw: any): FriendRequest {
  const senderId = Number(raw?.requesterId ?? raw?.senderId ?? raw?.friendId ?? 0);
  return {
    id: Number(raw?.requestId ?? raw?.id ?? senderId),
    senderId,
    senderUsername: String(raw?.displayName ?? raw?.username ?? raw?.senderUsername ?? '사용자'),
    senderProfileImage: raw?.profileImage ?? raw?.senderProfileImage ?? undefined,
    receiverId: Number(raw?.receiverId ?? raw?.friendId ?? 0),
    status: raw?.status ?? 'PENDING',
    createdAt: raw?.requestedAt ?? raw?.createdAt ?? '',
  };
}

export function normalizeUserSearchResult(raw: any): UserSearchResult {
  return {
    id: Number(raw?.userId ?? raw?.id ?? 0),
    username: String(raw?.username ?? 'unknown'),
    displayName: raw?.displayName ?? raw?.username ?? '사용자',
    profileImage: raw?.profileImage ?? undefined,
    isFriend: Boolean(raw?.isFriend),
    hasPendingRequest: Boolean(raw?.hasPendingRequest),
  };
}

export const friendsApi = {
  getFriends: async (): Promise<Friend[]> => {
    const response = await apiClient.get<any>('/api/v1/friends/list');
    return toArray(response.data).map(normalizeFriend);
  },

  searchUsers: async (query: string): Promise<UserSearchResult[]> => {
    const response = await apiClient.get<any>('/api/v1/friends/search', {
      params: {query},
    });
    return toArray(response.data).map(normalizeUserSearchResult);
  },

  sendFriendRequest: async (friendId: number): Promise<void> => {
    await apiClient.post('/api/v1/friends/request', {friendId});
  },

  acceptFriendRequest: async (requesterId: number): Promise<void> => {
    await apiClient.post('/api/v1/friends/accept', {requesterId});
  },

  rejectFriendRequest: async (requesterId: number): Promise<void> => {
    await apiClient.post('/api/v1/friends/reject', {requesterId});
  },

  unfriend: async (friendId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/friends/unfriend/${friendId}`);
  },

  blockUser: async (userId: number): Promise<void> => {
    await apiClient.post('/api/v1/friends/block', {userId});
  },

  getPendingRequests: async (): Promise<FriendRequest[]> => {
    const response = await apiClient.get<any>('/api/v1/friends/requests/received');
    return toArray(response.data).map(normalizeFriendRequest);
  },

  getSentRequests: async (): Promise<FriendRequest[]> => {
    const response = await apiClient.get<any>('/api/v1/friends/requests/sent');
    return toArray(response.data).map(normalizeFriendRequest);
  },
};

export default friendsApi;
