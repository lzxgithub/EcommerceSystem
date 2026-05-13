import { apiClient } from './client'
import type { Product, ProductCreateRequest, ProductListResponse, ProductUpdateRequest } from '../types/product'

export const productsApi = {
  list: async (params: { page?: number; page_size?: number; q?: string; category?: string }): Promise<ProductListResponse> => {
    const res = await apiClient.get<ProductListResponse>('/api/merchant/products', { params })
    return res.data
  },

  get: async (id: string): Promise<Product> => {
    const res = await apiClient.get<Product>(`/api/merchant/products/${id}`)
    return res.data
  },

  create: async (data: ProductCreateRequest): Promise<Product> => {
    const res = await apiClient.post<Product>('/api/merchant/products', data)
    return res.data
  },

  update: async (id: string, data: ProductUpdateRequest): Promise<Product> => {
    const res = await apiClient.put<Product>(`/api/merchant/products/${id}`, data)
    return res.data
  },

  deactivate: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/merchant/products/${id}`)
  },
}
