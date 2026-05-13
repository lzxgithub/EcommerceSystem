export interface MerchantOrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  unit_price: number
}

export interface MerchantOrder {
  id: string
  user_id: string
  status: string
  total_amount: number
  shipping_address: {
    name?: string
    phone?: string
    address?: string
    city?: string
    zip?: string
    [key: string]: string | undefined
  }
  created_at: string
  paid_at: string | null
  items: MerchantOrderItem[]
}

export interface MerchantOrderListResponse {
  items: MerchantOrder[]
  total: number
  page: number
  page_size: number
  total_pages: number
}
