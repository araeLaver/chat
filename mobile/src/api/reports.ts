import apiClient from './axios';

export interface ReportPayload {
  reportedUserId?: number;
  messageId?: number;
  roomId?: string;
  reason: string;
  description?: string;
}

export const reportsApi = {
  submitReport: async (payload: ReportPayload): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.post('/api/v1/reports', payload);
    return response.data;
  },
};

export default reportsApi;
