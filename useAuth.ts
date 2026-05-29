'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/lib/auth.api';
import { normalizeIndianPhone } from '@/lib/utils';

export function useAuth() {
  const { farmer, tokens, isAuthenticated, setAuth, setFarmer, logout: storeLogout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const sendOTP = useCallback(async (rawPhone: string): Promise<{ isNewUser: boolean; devOtp?: string } | null> => {
    setIsLoading(true);
    try {
      const phone = normalizeIndianPhone(rawPhone);
      const res = await authApi.sendOTP(phone);
      if (res.success && res.data) {
        toast.success(`OTP sent to ${phone}`);
        return { isNewUser: res.data.isNewUser, devOtp: res.data.devOtp };
      }
      throw new Error(res.message || 'Failed to send OTP');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Failed to send OTP';
      toast.error(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyOTP = useCallback(async (rawPhone: string, otp: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const phone = normalizeIndianPhone(rawPhone);
      const res = await authApi.verifyOTP(phone, otp);
      if (res.success && res.data) {
        setAuth(res.data.farmer, res.data.tokens);
        toast.success('Welcome to Raitha Direct! 🌾');
        router.push('/dashboard');
        return true;
      }
      throw new Error(res.message || 'Verification failed');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Invalid OTP';
      toast.error(msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [setAuth, router]);

  const logout = useCallback(async () => {
    try {
      if (tokens?.refreshToken) {
        await authApi.logout(tokens.refreshToken);
      }
    } catch { /* ignore errors on logout */ }
    storeLogout();
    router.push('/auth/login');
    toast.success('Logged out successfully');
  }, [tokens, storeLogout, router]);

  return {
    farmer,
    tokens,
    isAuthenticated,
    isLoading,
    sendOTP,
    verifyOTP,
    logout,
    setFarmer,
  };
}
