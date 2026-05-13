export interface Product {
  id: string
  name: string
  description: string
  price: number
  stock: number
  category: string
  images: string[]
  is_active: boolean
  created_at: string
}

export interface ProductListResponse {
  items: Product[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ProductSearchResponse extends ProductListResponse {
  query: string
}

export interface ProductListParams {
  page?: number
  page_size?: number
  category?: string
  sort_by?: string
  sort_order?: string
  min_price?: number
  max_price?: number
}
