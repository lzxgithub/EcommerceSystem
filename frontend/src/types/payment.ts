export interface CreatePaymentRequest {
  order_id: string
  payment_method: 'wechat' | 'alipay' | 'bank_card'
}

export interface PaymentResponse {
  id: string
  order_id: string
  payment_method: string
  mock_transaction_id: string
  amount: number
  status: string
  created_at: string
}

export interface ConfirmPaymentRequest {
  payment_id: string
}

export interface ConfirmPaymentResponse {
  status: string
  order_id: string
  paid_at: string
}
