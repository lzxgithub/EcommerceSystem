import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, UserProfile } from '../types/auth'

interface AuthState {
  user: User | null
  profile: UserProfile | null
  accessToken: string | null
  refreshToken: string | null
  setAuth: (user: User, accessToken: string, refreshToken: string) => void
  setProfile: (profile: UserProfile) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      accessToken: null,
      refreshToken: null,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      setProfile: (profile) => set({ profile }),
      clearAuth: () => set({ user: null, profile: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
)
