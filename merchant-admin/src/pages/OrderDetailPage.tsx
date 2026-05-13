import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { ordersApi } from '../api/orders'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import type { MerchantOrder } from '../types/order'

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
  const { shopName, clearAuth } = useAuthStore()
  const [order, setOrder] = useState<MerchantOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    ordersApi.get(id)
      .then(setOrder)
      .catch(() => setError('订单不存在或加载失败'))
      .finally(() => setLoading(false))
  }, [id])

  const handleLogout = async () => {
    try { await authApi.logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">商家后台</h1>
          <p className="text-xs text-gray-500">{shopName}</p>
        </div>
        <nav className="flex items-center gap-4">
          <Link to="/products" className="text-sm text-gray-600 hover:text-blue-600">商品管理</Link>
          <Link to="/orders" className="text-sm font-medium text-blue-600">订单管理</Link>
          <Link to="/profile" className="text-sm text-gray-600 hover:text-blue-600">店铺资料</Link>
          <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-700">退出</button>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/orders" className="text-gray-400 hover:text-gray-600 text-sm">← 返回订单列表</Link>
          <h2 className="text-base font-semibold text-gray-800">订单详情</h2>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16 text-gray-400 text-sm">加载中...</div>
        )}

        {error && (
          <div className="text-center py-16 text-red-500 text-sm">{error}</div>
        )}

        {order && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500 mb-1">订单号</p>
                  <p className="font-mono text-gray-900">{order.id}</p>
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
                <div>
                  <p className="text-gray-500 mb-1">订单金额</p>
                  <p className="text-lg font-bold text-blue-600">¥{Number(order.total_amount).toFixed(2)}</p>
                </div>
              </div>
            </div>

            {order.shipping_address && Object.keys(order.shipping_address).length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-800 mb-3">收货地址</h3>
                <div className="text-sm text-gray-700 space-y-1">
                  {order.shipping_address.name && <p>收货人：{order.shipping_address.name}</p>}
                  {order.shipping_address.phone && <p>手机号：{order.shipping_address.phone}</p>}
                  {order.shipping_address.city && <p>城市：{order.shipping_address.city}</p>}
                  {order.shipping_address.address && <p>地址：{order.shipping_address.address}</p>}
                  {order.shipping_address.zip && <p>邮编：{order.shipping_address.zip}</p>}
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-800">商品列表</h3>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">商品名称</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">单价</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">数量</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">小计</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {order.items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{item.product_name}</td>
                      <td className="px-4 py-3 text-right text-gray-700">¥{Number(item.unit_price).toFixed(2)}</td>
                      <td className="px-4 py-3 text-right text-gray-700">{item.quantity}</td>
                      <td className="px-4 py-3 text-right font-medium text-blue-600">
                        ¥{(Number(item.unit_price) * item.quantity).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link to={`/products/${item.product_id}`} className="text-blue-600 hover:underline text-xs">
                          查看商品
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
