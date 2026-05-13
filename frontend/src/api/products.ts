import { apiClient } from './client'
import type {
  Product,
  ProductListResponse,
  ProductSearchResponse,
  ProductListParams,
} from '../types/product'

export const productsApi = {
  getProducts: async (params?: ProductListParams): Promise<ProductListResponse> => {
    const response = await apiClient.get<ProductListResponse>('/api/products', { params })
    return response.data
  },

  searchProducts: async (
    q: string,
    page?: number,
    page_size?: number
  ): Promise<ProductSearchResponse> => {
    const response = await apiClient.get<ProductSearchResponse>('/api/products/search', {
      params: { q, page, page_size },
    })
    return response.data
  },

  getProduct: async (id: string): Promise<Product> => {
    const response = await apiClient.get<Product>(`/api/products/${id}`)
    return response.data
  },
}
