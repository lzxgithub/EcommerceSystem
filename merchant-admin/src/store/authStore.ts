import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  accessToken: string | null
  merchantEmail: string | null
  shopName: string | null
  setAuth: (accessToken: string, email: string, shopName: string) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      merchantEmail: null,
      shopName: null,
      setAuth: (accessToken, merchantEmail, shopName) =>
        set({ accessToken, merchantEmail, shopName }),
      clearAuth: () => set({ accessToken: null, merchantEmail: null, shopName: null }),
    }),
    { name: 'merchant-auth' }
  )
)
