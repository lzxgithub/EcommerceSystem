import { apiClient } from './client'
import type {
  Merchant,
  MerchantLoginRequest,
  MerchantRegisterRequest,
  MerchantTokenResponse,
  MerchantProfile,
  UpdateMerchantProfileRequest,
} from '../types/auth'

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

  getProfile: async (): Promise<MerchantProfile> => {
    const res = await apiClient.get<MerchantProfile>('/api/merchant/auth/profile')
    return res.data
  },

  updateProfile: async (data: UpdateMerchantProfileRequest): Promise<MerchantProfile> => {
    const res = await apiClient.put<MerchantProfile>('/api/merchant/auth/profile', data)
    return res.data
  },
}
