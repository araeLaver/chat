import apiClient from './axios';
import type { User, LoginRequest, LoginResponse, RegisterRequest, AnonymousRegisterRequest } from '../types';

export const authApi = {
  // 회원가입
  register: async (data: RegisterRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/api/v1/auth/register', data);
    return response.data;
  },

  // 익명 가입 (1초 게스트 체험 포함)
  registerAnonymous: async (data: AnonymousRegisterRequest): Promise<LoginResponse> => {
    const cleanName = (data.username || 'BEAM_Guest').trim();
    const safeUsername = cleanName.length < 3 ? `${cleanName}_01` : cleanName.slice(0, 20);
    const payload = {
      username: safeUsername,
      password: (data as any).password || `BeamGuest#${Math.random().toString(36).slice(2, 10)}!9`,
      displayName: (data as any).displayName || safeUsername,
      preferredLanguage: 'ko',
    };
    const response = await apiClient.post<LoginResponse>('/api/v1/auth/register/anonymous', payload);
    return response.data;
  },

  // 로그인
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/api/v1/auth/login', data);
    return response.data;
  },

  // 현재 사용자 정보
  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<User>('/api/users/me');
    return response.data;
  },

  // 프로필 업데이트
  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await apiClient.put<User>('/api/users/me', data);
    return response.data;
  },

  // 비밀번호 변경
  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiClient.put('/api/users/me/password', {
      currentPassword,
      newPassword,
    });
  },

  // 프라이버시 설정 조회
  getPrivacySettings: async (): Promise<{ ghostMode: boolean; disableIpLogging: boolean; hidePhoneNumber?: boolean }> => {
    const response = await apiClient.get('/api/privacy/settings');
    return response.data;
  },

  // 프라이버시 설정 업데이트
  updatePrivacySettings: async (data: { ghostMode?: boolean; disableIpLogging?: boolean; hidePhoneNumber?: boolean }): Promise<void> => {
    await apiClient.put('/api/privacy/settings', data);
  },

  // 활성 기기 세션 목록 조회 (텔레그램 스타일 멀티 디바이스 보안)
  getActiveSessions: async (): Promise<{
    sessions: Array<{
      id: number;
      sessionId: string;
      ipAddress: string;
      userAgent: string;
      isOnline: boolean;
      lastActivity: string;
      connectedAt: string;
    }>;
    count: number;
  }> => {
    const response = await apiClient.get('/api/v1/sessions');
    return response.data;
  },

  // 특정 기기 세션 원격 종료
  terminateSession: async (sessionId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/sessions/${sessionId}`);
  },

  // 현재 기기를 제외한 모든 세션 종료
  terminateOtherSessions: async (): Promise<void> => {
    await apiClient.delete('/api/v1/sessions/others');
  },

  // 번역 설정 조회
  getTranslationSettings: async () => {
    const response = await apiClient.get('/api/translate/settings');
    return response.data;
  },

  // 번역 설정 업데이트
  updateTranslationSettings: async (data: { autoTranslate?: boolean; preferredLanguage?: string }): Promise<void> => {
    await apiClient.put('/api/translate/settings', data);
  },

  // 로그아웃 (토큰 무효화)
  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {
      // 로그아웃 실패해도 로컬에서 처리
    }
  },

  // 토큰 갱신
  refreshToken: async (): Promise<{ token: string }> => {
    const response = await apiClient.post('/api/auth/refresh');
    return response.data;
  },

  // 회원 탈퇴 (계정 삭제)
  deleteAccount: async (): Promise<void> => {
    await apiClient.delete('/api/v1/auth/account');
  },
};
