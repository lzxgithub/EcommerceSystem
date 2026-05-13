export interface PaymentIntent {
  payment_intent_id: string
  client_secret: string
  amount: number
  currency: string
}

export interface PaymentConfirmResponse {
  status: string
  order_id: string
  paid_at: string
}

export interface Payment {
  id: string
  order_id: string
  stripe_payment_intent_id: string
  amount: number
  status: 'pending' | 'succeeded' | 'failed'
  created_at: string
}
