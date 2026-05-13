import { apiClient } from './client'
import type { PaymentIntent, PaymentConfirmResponse, Payment } from '../types/payment'

export const paymentsApi = {
  createIntent: async (order_id: string): Promise<PaymentIntent> => {
    const response = await apiClient.post<PaymentIntent>('/api/payments/create-intent', {
      order_id,
    })
    return response.data
  },

  confirmPayment: async (payment_intent_id: string): Promise<PaymentConfirmResponse> => {
    const response = await apiClient.post<PaymentConfirmResponse>('/api/payments/confirm', {
      payment_intent_id,
    })
    return response.data
  },

  getPayment: async (order_id: string): Promise<Payment> => {
    const response = await apiClient.get<Payment>(`/api/payments/${order_id}`)
    return response.data
  },
}
