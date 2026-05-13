import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MerchantProfile } from '../types/auth'

interface AuthState {
  accessToken: string | null
  merchantEmail: string | null
  shopName: string | null
  profile: MerchantProfile | null
  setAuth: (accessToken: string, email: string, shopName: string) => void
  setProfile: (profile: MerchantProfile) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      merchantEmail: null,
      shopName: null,
      profile: null,
      setAuth: (accessToken, merchantEmail, shopName) =>
        set({ accessToken, merchantEmail, shopName }),
      setProfile: (profile) => set({ profile, shopName: profile.shop_name }),
      clearAuth: () => set({ accessToken: null, merchantEmail: null, shopName: null, profile: null }),
    }),
    { name: 'merchant-auth' }
  )
)
