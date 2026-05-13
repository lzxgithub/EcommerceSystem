import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ordersApi } from '../api/orders'
import type { Order } from '../types/order'

const STATUS_LABELS: Record<string, string> = {
  pending: '待支付',
  paid: '已支付',
  cancelled: '已取消',
  refunded: '已退款',
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
  refunded: 'bg-red-100 text-red-600',
}

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    ordersApi.listOrders()
      .then(setOrders)
      .catch(() => setError('加载订单失败，请稍后重试'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-gray-900 mb-6">历史订单</h1>

      {loading && (
        <div className="text-center py-16 text-gray-400 text-sm">加载中...</div>
      )}

      {error && (
        <div className="text-center py-16 text-red-500 text-sm">{error}</div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-400 text-sm mb-4">暂无订单记录</p>
          <Link to="/" className="text-indigo-600 text-sm hover:underline">去购物</Link>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block bg-white border border-gray-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-gray-500">{order.id.slice(0, 8)}...</span>
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-500'}`}>
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  {order.items.length} 件商品
                  <span className="mx-2 text-gray-300">·</span>
                  {new Date(order.created_at).toLocaleDateString('zh-CN')}
                </div>
                <span className="text-base font-bold text-indigo-600">
                  ¥{Number(order.total_amount).toFixed(2)}
                </span>
              </div>

              {order.items.length > 0 && (
                <div className="mt-2 text-xs text-gray-400 truncate">
                  {order.items.map(i => i.product_name ?? '商品').join('、')}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
