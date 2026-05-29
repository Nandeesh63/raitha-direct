import apiClient from '@/lib/api-client';
import { ApiResponse, AuthTokens, Farmer } from '@/types';

export interface SendOTPResponse {
  phone: string;
  isNewUser: boolean;
  expiresAt: string;
  devOtp?: string; // Only in development
}

export interface VerifyOTPResponse {
  farmer: Farmer;
  tokens: AuthTokens;
}

export const authApi = {
  sendOTP: async (phone: string) => {
    const { data } = await apiClient.post<ApiResponse<SendOTPResponse>>('/auth/send-otp', { phone });
    return data;
  },

  verifyOTP: async (phone: string, otp: string) => {
    const { data } = await apiClient.post<ApiResponse<VerifyOTPResponse>>('/auth/verify-otp', { phone, otp });
    return data;
  },

  refreshToken: async (refreshToken: string) => {
    const { data } = await apiClient.post<ApiResponse<{ tokens: AuthTokens }>>('/auth/refresh', { refreshToken });
    return data;
  },

  logout: async (refreshToken?: string) => {
    const { data } = await apiClient.post<ApiResponse<null>>('/auth/logout', { refreshToken });
    return data;
  },
};
