export interface ShippingAddress {
  name: string
  phone: string
  address: string
  city: string
  zip: string
}

export interface OrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  unit_price: number
  subtotal: number
}

export interface Order {
  id: string
  status: 'pending' | 'paid' | 'cancelled' | 'refunded'
  total_amount: number
  items: OrderItem[]
  shipping_address: ShippingAddress
  payment?: {
    status: string
    stripe_payment_intent_id: string
  }
  created_at: string
  paid_at: string | null
}

export interface CreateOrderRequest {
  items: {
    product_id: string
    quantity: number
  }[]
  shipping_address: ShippingAddress
}
