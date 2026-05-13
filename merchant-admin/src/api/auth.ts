import { apiClient } from './client'
import type { Merchant, MerchantLoginRequest, MerchantRegisterRequest, MerchantTokenResponse } from '../types/auth'

export const authApi = {
  register: async (data: MerchantRegisterRequest): Promise<Merchant> => {
    const res = await apiClient.post<Merchant>('/api/merchant/auth/register', data)
    return res.data
  },

  login: async (data: MerchantLoginRequest): Promise<MerchantTokenResponse> => {
    const res = await apiClient.post<MerchantTokenResponse>('/api/merchant/auth/login', data)
    return res.data
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/api/merchant/auth/logout')
  },
}
