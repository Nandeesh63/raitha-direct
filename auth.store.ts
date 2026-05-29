'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Farmer, AuthTokens } from '@/types';

interface AuthStore {
  farmer: Farmer | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isHydrated: boolean;

  setAuth: (farmer: Farmer, tokens: AuthTokens) => void;
  setFarmer: (farmer: Farmer) => void;
  setTokens: (tokens: AuthTokens) => void;
  logout: () => void;
  setHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      farmer: null,
      tokens: null,
      isAuthenticated: false,
      isHydrated: false,

      setAuth: (farmer, tokens) =>
        set({ farmer, tokens, isAuthenticated: true }),

      setFarmer: (farmer) =>
        set({ farmer }),

      setTokens: (tokens) =>
        set({ tokens }),

      logout: () =>
        set({ farmer: null, tokens: null, isAuthenticated: false }),

      setHydrated: (v) => set({ isHydrated: v }),
    }),
    {
      name: 'raitha-auth',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? localStorage : {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      ),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      // Only persist tokens + farmer, not UI state
      partialize: (state) => ({
        farmer: state.farmer,
        tokens: state.tokens,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
