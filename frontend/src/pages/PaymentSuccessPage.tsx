import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { ordersApi } from '../api/orders'
import type { Order } from '../types/order'

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const orderId = searchParams.get('orderId')
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderId) { setLoading(false); return }
    ordersApi.getOrder(orderId)
      .then(setOrder)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [orderId])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">支付成功</h1>
          <p className="text-gray-500 text-sm">您的订单已支付成功，感谢您的购买</p>
        </div>

        {loading ? (
          <div className="text-center py-4 text-gray-400 text-sm">加载订单详情...</div>
        ) : order ? (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>订单号</span>
                <span className="font-mono text-gray-800 text-xs break-all max-w-[60%] text-right">{order.id}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>下单时间</span>
                <span className="text-gray-800">{new Date(order.created_at).toLocaleString('zh-CN')}</span>
              </div>
              {order.paid_at && (
                <div className="flex justify-between text-gray-500">
                  <span>支付时间</span>
                  <span className="text-gray-800">{new Date(order.paid_at).toLocaleString('zh-CN')}</span>
                </div>
              )}
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700">已购商品</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{item.product_name ?? '商品'}</p>
                      <p className="text-xs text-gray-500 mt-0.5">x{item.quantity}</p>
                    </div>
                    <span className="text-indigo-600 font-semibold">
                      ¥{(Number(item.unit_price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3 border-t border-gray-200 flex justify-between font-semibold text-sm">
                <span>合计</span>
                <span className="text-indigo-600 text-base">¥{Number(order.total_amount).toFixed(2)}</span>
              </div>
            </div>

            {order.shipping_address && (
              <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-1">
                <p className="font-medium text-gray-700 mb-2">收货信息</p>
                <p className="text-gray-600">收货人：{order.shipping_address.name}</p>
                <p className="text-gray-600">手机号：{order.shipping_address.phone}</p>
                <p className="text-gray-600">地址：{order.shipping_address.city} {order.shipping_address.address}</p>
              </div>
            )}
          </div>
        ) : orderId ? (
          <div className="bg-gray-50 rounded-lg p-3 mb-4 text-center">
            <p className="text-xs text-gray-500">订单号</p>
            <p className="text-sm font-mono font-medium text-gray-800 mt-1 break-all">{orderId}</p>
          </div>
        ) : null}

        <button
          onClick={() => navigate('/')}
          className="w-full mt-6 bg-indigo-600 text-white py-2.5 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          返回首页
        </button>
      </div>
    </div>
  )
}
