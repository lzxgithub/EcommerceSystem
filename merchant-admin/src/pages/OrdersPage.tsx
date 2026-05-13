import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ordersApi } from '../api/orders'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import type { MerchantOrder, MerchantOrderListResponse } from '../types/order'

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
  const navigate = useNavigate()
  const { shopName, clearAuth } = useAuthStore()
  const [data, setData] = useState<MerchantOrderListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const res = await ordersApi.list({
        page,
        page_size: 20,
        status_filter: statusFilter || undefined,
      })
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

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

      <main className="max-w-6xl mx-auto px-6 py-6">
        <div className="flex items-center gap-4 mb-6">
          <h2 className="text-base font-semibold text-gray-800">订单列表</h2>
          <div className="flex gap-2">
            {['', 'pending', 'paid'].map((s) => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1) }}
                className={`px-3 py-1 text-xs rounded-full border transition-colors ${statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 text-gray-600 hover:border-blue-400'}`}
              >
                {s === '' ? '全部' : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400 text-sm">加载中...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-gray-400 text-sm">暂无订单</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">订单号</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">状态</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">金额</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">商品数</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">下单时间</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((order: MerchantOrder) => (
                  <tr key={order.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/orders/${order.id}`)}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{order.id.slice(0, 8)}...</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STATUS_LABELS[order.status] ?? order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-blue-600">¥{Number(order.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{order.items.length} 件</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(order.created_at).toLocaleString('zh-CN')}</td>
                    <td className="px-4 py-3 text-center">
                      <Link
                        to={`/orders/${order.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-600 hover:underline text-xs"
                      >
                        查看详情
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50">上一页</button>
            <span className="text-sm text-gray-600">{page} / {data.total_pages}</span>
            <button onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))} disabled={page === data.total_pages} className="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50">下一页</button>
          </div>
        )}
      </main>
    </div>
  )
}
