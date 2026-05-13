import { apiClient } from './client'
import type { CartResponse, UpsertCartItemRequest } from '../types/cart'

export const cartApi = {
  getCart: async (): Promise<CartResponse> => {
    const response = await apiClient.get<CartResponse>('/api/cart')
    return response.data
  },

  upsertItem: async (data: UpsertCartItemRequest): Promise<CartResponse> => {
    const response = await apiClient.post<CartResponse>('/api/cart/items', data)
    return response.data
  },

  removeItem: async (productId: string): Promise<CartResponse> => {
    const response = await apiClient.delete<CartResponse>(`/api/cart/items/${productId}`)
    return response.data
  },

  clearCart: async (): Promise<void> => {
    await apiClient.delete('/api/cart')
  },

  syncCart: async (items: UpsertCartItemRequest[]): Promise<CartResponse> => {
    const response = await apiClient.post<CartResponse>('/api/cart/sync', { items })
    return response.data
  },
}
