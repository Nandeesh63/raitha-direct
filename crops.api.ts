import apiClient from '@/lib/api-client';
import { ApiResponse, Crop, CropFilters } from '@/types';

export interface CropsListResponse {
  crops: Crop[];
  pagination: {
    page: number; limit: number; total: number;
    totalPages: number; hasNext: boolean; hasPrev: boolean;
  };
}

export const cropsApi = {
  list: async (filters: CropFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.append(k, String(v));
    });
    const { data } = await apiClient.get<ApiResponse<CropsListResponse>>(`/crops?${params}`);
    return data;
  },

  getMy: async (page = 1, limit = 20) => {
    const { data } = await apiClient.get<ApiResponse<CropsListResponse>>(`/crops/my?page=${page}&limit=${limit}`);
    return data;
  },

  getById: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<{ crop: Crop }>>(`/crops/${id}`);
    return data;
  },

  create: async (formData: FormData) => {
    const { data } = await apiClient.post<ApiResponse<{ crop: Crop }>>('/crops', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  update: async (id: string, formData: FormData) => {
    const { data } = await apiClient.put<ApiResponse<{ crop: Crop }>>(`/crops/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  delete: async (id: string) => {
    const { data } = await apiClient.delete<ApiResponse<null>>(`/crops/${id}`);
    return data;
  },
};
