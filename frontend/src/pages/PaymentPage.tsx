import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'
import { paymentsApi } from '../api/payments'
import type { PaymentIntent } from '../types/payment'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
const stripePromise = stripeKey ? loadStripe(stripeKey as string) : null

interface PaymentFormProps {
  paymentIntentId: string
  orderId: string
}

function PaymentForm({ paymentIntentId, orderId }: PaymentFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setLoading(true)
    setError(null)

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    })

    if (stripeError) {
      setError(stripeError.message ?? '支付失败，请重试')
      setLoading(false)
      return
    }

    try {
      await paymentsApi.confirmPayment(paymentIntentId)
      navigate(`/payment/success?orderId=${orderId}`)
    } catch {
      setError('支付确认失败，请联系客服')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? '支付中...' : '确认支付'}
      </button>
    </form>
  )
}

export function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const [intent, setIntent] = useState<PaymentIntent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) return
    paymentsApi
      .createIntent(orderId)
      .then(setIntent)
      .catch(() => setError('获取支付信息失败'))
      .finally(() => setLoading(false))
  }, [orderId])

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || !intent) {
    return (
      <div className="text-center py-32 text-red-500">
        <p>{error ?? '支付信息不存在'}</p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <h1 className="text-xl font-bold text-gray-900 mb-2">支付订单</h1>
        <p className="text-sm text-gray-500 mb-6">
          订单金额：
          <span className="text-indigo-600 font-semibold">
            {intent.currency.toUpperCase()} {(intent.amount / 100).toFixed(2)}
          </span>
        </p>

        <Elements
          stripe={stripePromise}
          options={{ clientSecret: intent.client_secret }}
        >
          <PaymentForm
            paymentIntentId={intent.payment_intent_id}
            orderId={orderId ?? ''}
          />
        </Elements>
      </div>
    </div>
  )
}
