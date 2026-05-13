import { apiClient } from './client'
import type { MerchantOrder, MerchantOrderListResponse } from '../types/order'

export const ordersApi = {
  list: async (params: {
    page?: number
    page_size?: number
    status_filter?: string
  }): Promise<MerchantOrderListResponse> => {
    const res = await apiClient.get<MerchantOrderListResponse>('/api/merchant/orders', { params })
    return res.data
  },

  get: async (id: string): Promise<MerchantOrder> => {
    const res = await apiClient.get<MerchantOrder>(`/api/merchant/orders/${id}`)
    return res.data
  },
}
