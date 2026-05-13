import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import type { LoginRequest, RegisterRequest } from '../types/auth'

export function useAuth() {
  const { user, accessToken, setAuth, clearAuth } = useAuthStore()

  const login = async (data: LoginRequest) => {
    const response = await authApi.login(data)
    const userInfo = {
      id: '',
      email: data.email,
      username: '',
      created_at: '',
    }
    setAuth(userInfo, response.access_token, response.refresh_token)
    return response
  }

  const register = async (data: RegisterRequest) => {
    const newUser = await authApi.register(data)
    const loginResponse = await authApi.login({
      email: data.email,
      password: data.password,
    })
    setAuth(newUser, loginResponse.access_token, loginResponse.refresh_token)
    return newUser
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } finally {
      clearAuth()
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
