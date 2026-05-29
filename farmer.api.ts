import apiClient from '@/lib/api-client';
import { ApiResponse, Farmer } from '@/types';

export const farmerApi = {
  getProfile: async () => {
    const { data } = await apiClient.get<ApiResponse<{ farmer: Farmer }>>('/farmers/profile');
    return data;
  },

  updateProfile: async (formData: FormData) => {
    const { data } = await apiClient.put<ApiResponse<{ farmer: Farmer }>>('/farmers/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  getById: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<{ farmer: Farmer }>>(`/farmers/${id}`);
    return data;
  },
};
