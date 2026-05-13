import { apiClient } from './client'
import type {
  CreatePaymentRequest,
  PaymentResponse,
  ConfirmPaymentRequest,
  ConfirmPaymentResponse,
} from '../types/payment'

export const paymentsApi = {
  createPayment: async (data: CreatePaymentRequest): Promise<PaymentResponse> => {
    const response = await apiClient.post<PaymentResponse>('/api/payments/create', data)
    return response.data
  },

  confirmPayment: async (data: ConfirmPaymentRequest): Promise<ConfirmPaymentResponse> => {
    const response = await apiClient.post<ConfirmPaymentResponse>('/api/payments/confirm', data)
    return response.data
  },

  getPayment: async (order_id: string): Promise<PaymentResponse> => {
    const response = await apiClient.get<PaymentResponse>(`/api/payments/${order_id}`)
    return response.data
  },
}
