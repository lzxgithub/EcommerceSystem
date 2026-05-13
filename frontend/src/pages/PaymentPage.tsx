import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ordersApi } from '../api/orders'
import { paymentsApi } from '../api/payments'
import type { Order } from '../types/order'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

const PAYMENT_METHODS = [
  { id: 'wechat' as const, label: '微信支付', icon: '💚', desc: '使用微信扫码支付' },
  { id: 'alipay' as const, label: '支付宝', icon: '💙', desc: '使用支付宝扫码支付' },
  { id: 'bank_card' as const, label: '银行卡', icon: '💳', desc: '使用绑定的银行卡支付' },
]

export function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'wechat' | 'alipay' | 'bank_card'>('alipay')
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) return
    ordersApi
      .getOrder(orderId)
      .then(setOrder)
      .catch(() => setError('获取订单信息失败'))
      .finally(() => setLoading(false))
  }, [orderId])

  const handlePay = async () => {
    if (!order) return
    setPaying(true)
    setPayError(null)
    try {
      const payment = await paymentsApi.createPayment({
        order_id: order.id,
        payment_method: selectedMethod,
      })
      await paymentsApi.confirmPayment({ payment_id: payment.id })
      navigate(`/payment/success?orderId=${order.id}`)
    } catch {
      setPayError('支付失败，请重试')
    } finally {
      setPaying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="text-center py-32 text-red-500">
        <p>{error ?? '订单不存在'}</p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">确认支付</h1>
          <p className="text-sm text-gray-500">订单号：{order.id.slice(0, 8)}...</p>
        </div>

        <div className="border border-gray-100 rounded-lg p-4 space-y-2">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-700">
                {item.product_name ?? '商品'} x{item.quantity}
              </span>
              <span className="text-gray-900">¥{(Number(item.unit_price) * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="border-t border-gray-100 pt-2 flex justify-between font-semibold">
            <span>合计</span>
            <span className="text-indigo-600 text-lg">¥{Number(order.total_amount).toFixed(2)}</span>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">选择支付方式</p>
          <div className="space-y-2">
            {PAYMENT_METHODS.map((method) => (
              <label
                key={method.id}
                className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                  selectedMethod === method.id
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value={method.id}
                  checked={selectedMethod === method.id}
                  onChange={() => setSelectedMethod(method.id)}
                  className="text-indigo-600"
                />
                <span className="text-xl">{method.icon}</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">{method.label}</p>
                  <p className="text-xs text-gray-500">{method.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {payError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
            {payError}
          </div>
        )}

        <button
          onClick={handlePay}
          disabled={paying}
          className="w-full bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {paying ? '支付中...' : `确认支付 ¥${Number(order.total_amount).toFixed(2)}`}
        </button>
      </div>
    </div>
  )
}
