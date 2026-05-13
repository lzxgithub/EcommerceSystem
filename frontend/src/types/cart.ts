export interface CartItem {
  product_id: string
  product_name: string
  price: number
  quantity: number
  image_url: string
}

export interface CartResponse {
  items: CartItem[]
  total_amount: number
}

export interface UpsertCartItemRequest {
  product_id: string
  quantity: number
}
