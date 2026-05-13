import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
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

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    ordersApi.getOrder(id)
      .then(setOrder)
      .catch(() => setError('订单不存在或加载失败'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return <div className="text-center py-16 text-gray-400 text-sm">加载中...</div>
  }

  if (error || !order) {
    return (
      <div className="text-center py-16">
        <p className="text-red-500 text-sm mb-4">{error || '订单不存在'}</p>
        <button onClick={() => navigate('/orders')} className="text-indigo-600 text-sm hover:underline">
          返回订单列表
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/orders" className="text-gray-400 hover:text-gray-600 text-sm">← 返回订单列表</Link>
        <h1 className="text-xl font-bold text-gray-900">订单详情</h1>
      </div>

      <div className="space-y-4">
        {/* 订单基本信息 */}
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500 mb-1">订单号</p>
              <p className="font-mono text-gray-900 text-xs break-all">{order.id}</p>
            </div>
            <div>
              <p className="text-gray-500 mb-1">状态</p>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-500'}`}>
                {STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>
            <div>
              <p className="text-gray-500 mb-1">下单时间</p>
              <p className="text-gray-900">{new Date(order.created_at).toLocaleString('zh-CN')}</p>
            </div>
            {order.paid_at && (
              <div>
                <p className="text-gray-500 mb-1">支付时间</p>
                <p className="text-gray-900">{new Date(order.paid_at).toLocaleString('zh-CN')}</p>
              </div>
            )}
            <div className="col-span-2">
              <p className="text-gray-500 mb-1">订单金额</p>
              <p className="text-xl font-bold text-indigo-600">¥{Number(order.total_amount).toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* 收货地址 */}
        {order.shipping_address && (
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">收货信息</h3>
            <div className="text-sm text-gray-700 space-y-1">
              <p>收货人：{order.shipping_address.name}</p>
              <p>手机号：{order.shipping_address.phone}</p>
              <p>地址：{order.shipping_address.city} {order.shipping_address.address}</p>
              {order.shipping_address.zip && <p>邮编：{order.shipping_address.zip}</p>}
            </div>
          </div>
        )}

        {/* 已购商品列表 */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-800">已购商品</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <Link
                key={item.id}
                to={`/products/${item.product_id}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.product_name ?? '商品'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    ¥{Number(item.unit_price).toFixed(2)} × {item.quantity}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-indigo-600">
                    ¥{(Number(item.unit_price) * item.quantity).toFixed(2)}
                  </span>
                  <span className="text-gray-300 text-xs">›</span>
                </div>
              </Link>
            ))}
          </div>
          <div className="px-5 py-3 border-t border-gray-100 flex justify-between text-sm font-semibold">
            <span className="text-gray-700">合计</span>
            <span className="text-indigo-600">¥{Number(order.total_amount).toFixed(2)}</span>
          </div>
        </div>

        {order.status === 'pending' && (
          <Link
            to={`/payment/${order.id}`}
            className="block w-full text-center bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            去支付
          </Link>
        )}
      </div>
    </div>
  )
}
