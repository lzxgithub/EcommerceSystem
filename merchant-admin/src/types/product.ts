export interface Product {
  id: string
  name: string
  description: string | null
  price: string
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

export interface ProductCreateRequest {
  name: string
  description?: string
  price: number
  stock: number
  category: string
  images: string[]
}

export interface ProductUpdateRequest {
  name?: string
  description?: string
  price?: number
  stock?: number
  category?: string
  images?: string[]
  is_active?: boolean
}
