import { useAuthStore } from '../store/authStore'
import { useCartStore } from '../store/cartStore'
import { authApi } from '../api/auth'
import type { LoginRequest, RegisterRequest } from '../types/auth'

export function useAuth() {
  const { user, accessToken, setAuth, setProfile, clearAuth } = useAuthStore()

  const login = async (data: LoginRequest) => {
    const response = await authApi.login(data)
    const userInfo = {
      id: '',
      email: data.email,
      username: '',
      created_at: '',
    }
    setAuth(userInfo, response.access_token, response.refresh_token)
    try {
      const profile = await authApi.getProfile()
      setProfile(profile)
    } catch {
      // profile fetch is non-critical
    }
    try {
      await useCartStore.getState().syncWithDB()
    } catch {
      // cart sync is non-critical
    }
    return response
  }

  const register = async (data: RegisterRequest) => {
    const newUser = await authApi.register(data)
    const loginResponse = await authApi.login({
      email: data.email,
      password: data.password,
    })
    setAuth(newUser, loginResponse.access_token, loginResponse.refresh_token)
    try {
      const profile = await authApi.getProfile()
      setProfile(profile)
    } catch {
      // profile fetch is non-critical
    }
    return newUser
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } finally {
      clearAuth()
      useCartStore.getState().clearCart()
    }
  }

  return {
    user,
    isAuthenticated: !!accessToken,
    login,
    register,
    logout,
  }
}
