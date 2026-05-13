import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { productsApi } from '../api/products'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import type { Product, ProductListResponse } from '../types/product'

export function DashboardPage() {
  const navigate = useNavigate()
  const { shopName, clearAuth } = useAuthStore()
  const [data, setData] = useState<ProductListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await productsApi.list({ page, page_size: 10, q: q || undefined, category: category || undefined })
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [page, q, category])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setQ(searchInput)
    setPage(1)
  }

  const handleLogout = async () => {
    try { await authApi.logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/login')
  }

  const handleDeactivate = async (id: string) => {
    if (!confirm('确认下架该商品？')) return
    await productsApi.deactivate(id)
    fetchProducts()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">商家后台</h1>
          <p className="text-xs text-gray-500">{shopName}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/products/add"
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + 新增商品
          </Link>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            退出登录
          </button>
        </div>
      </header>

      <nav className="bg-white border-b border-gray-100 px-6">
        <div className="flex gap-6">
          <Link to="/products" className="py-3 text-sm text-gray-600 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors">商品管理</Link>
          <Link to="/orders" className="py-3 text-sm text-gray-600 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors">订单管理</Link>
          <Link to="/profile" className="py-3 text-sm text-gray-600 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors">店铺资料</Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-6">
        {/* Search & Filter */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <form onSubmit={handleSearch} className="flex gap-3">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="搜索商品名称或描述..."
              className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1) }}
              placeholder="分类筛选"
              className="w-32 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-gray-800 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-900"
            >
              搜索
            </button>
            {(q || category) && (
              <button
                type="button"
                onClick={() => { setQ(''); setSearchInput(''); setCategory(''); setPage(1) }}
                className="text-sm text-gray-500 hover:text-gray-700 px-2"
              >
                清除
              </button>
            )}
          </form>
        </div>

        {/* Stats */}
        {data && (
          <p className="text-sm text-gray-500 mb-4">
            共 {data.total} 件商品
            {q && <span className="ml-2 text-blue-600">搜索："{q}"</span>}
          </p>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400 text-sm">加载中...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <p className="text-sm mb-3">暂无商品</p>
              <Link to="/products/add" className="text-blue-600 text-sm hover:underline">
                立即新增商品
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">商品</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">分类</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">价格</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">库存</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">状态</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((product: Product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.images[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-10 h-10 rounded object-cover bg-gray-100"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-gray-300 text-xs">无图</div>
                        )}
                        <span className="font-medium text-gray-900 max-w-xs truncate">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{product.category}</td>
                    <td className="px-4 py-3 text-right font-medium">¥{Number(product.price).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{product.stock}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${product.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {product.is_active ? '上架' : '下架'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          to={`/products/${product.id}`}
                          className="text-blue-600 hover:underline text-xs"
                        >
                          详情
                        </Link>
                        {product.is_active && (
                          <button
                            onClick={() => handleDeactivate(product.id)}
                            className="text-red-500 hover:underline text-xs"
                          >
                            下架
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50"
            >
              上一页
            </button>
            <span className="text-sm text-gray-600">
              {page} / {data.total_pages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
              disabled={page === data.total_pages}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50"
            >
              下一页
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
