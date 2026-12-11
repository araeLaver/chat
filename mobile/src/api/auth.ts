import apiClient from './axios';
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  AnonymousRegisterRequest,
  User,
} from '../types';

function normalizeAuthResponse(raw: any): LoginResponse {
  const token = raw?.token || raw?.accessToken || '';
  const user: User = raw?.user
    ? {
        ...raw.user,
        id: raw.user.id ?? raw.user.userId ?? raw.userId ?? 0,
        username: raw.user.username ?? raw.username ?? 'BEAM_User',
        displayName:
          raw.user.displayName ?? raw.displayName ?? raw.user.username ?? raw.username ?? 'BEAM_User',
      }
    : {
        id: raw?.userId ?? raw?.id ?? 0,
        username: raw?.username ?? 'BEAM_User',
        displayName: raw?.displayName ?? raw?.username ?? 'BEAM_User',
        email: raw?.email ?? '',
        phoneNumber: raw?.phoneNumber ?? '',
        isOnline: true,
      };
  return {token, user};
}

export const authApi = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post('/api/v1/auth/login', data);
    return normalizeAuthResponse(response.data);
  },

  register: async (data: RegisterRequest): Promise<LoginResponse> => {
    const response = await apiClient.post('/api/v1/auth/register', data);
    return normalizeAuthResponse(response.data);
  },

  registerAnonymous: async (
    data: AnonymousRegisterRequest,
  ): Promise<LoginResponse> => {
    const cleanName = (data.username || 'BEAM_Guest').trim();
    const safeUsername = cleanName.length < 3 ? `${cleanName}_01` : cleanName.slice(0, 20);
    const payload = {
      username: safeUsername,
      password: (data as any).password || `BeamGuest#${Math.random().toString(36).slice(2, 10)}!9`,
      displayName: (data as any).displayName || safeUsername,
      preferredLanguage: 'ko',
    };
    const response = await apiClient.post('/api/v1/auth/register/anonymous', payload);
    return normalizeAuthResponse(response.data);
  },

  getProfile: async (): Promise<User> => {
    const response = await apiClient.get<User>('/api/v1/auth/profile');
    return response.data;
  },

  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await apiClient.put<User>('/api/v1/auth/profile', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/api/v1/auth/logout');
  },

  deleteAccount: async (): Promise<void> => {
    await apiClient.delete('/api/v1/auth/account');
  },
};

export default authApi;
