import { apiClient } from './client'
import type { Order, CreateOrderRequest } from '../types/order'

export const ordersApi = {
  listOrders: async (): Promise<Order[]> => {
    const response = await apiClient.get<Order[]>('/api/orders')
    return response.data
  },

  createOrder: async (data: CreateOrderRequest): Promise<Order> => {
    const response = await apiClient.post<Order>('/api/orders', data)
    return response.data
  },

  getOrder: async (id: string): Promise<Order> => {
    const response = await apiClient.get<Order>(`/api/orders/${id}`)
    return response.data
  },
}
