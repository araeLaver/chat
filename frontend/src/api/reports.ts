import apiClient from './axios';

export interface ReportPayload {
  reportedUserId?: number;
  messageId?: number;
  roomId?: string;
  reason: string; // SPAM, ABUSE, HARASSMENT, INAPPROPRIATE_CONTENT, OTHER
  description?: string;
}

export const reportsApi = {
  // 사용자 또는 메시지 신고 접수
  submitReport: async (payload: ReportPayload): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.post('/api/v1/reports', payload);
    return response.data;
  },
};
