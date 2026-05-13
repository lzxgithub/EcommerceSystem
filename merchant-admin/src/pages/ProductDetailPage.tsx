import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { productsApi } from '../api/products'
import type { Product } from '../types/product'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeImage, setActiveImage] = useState(0)

  // Edit state
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editStock, setEditStock] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editImages, setEditImages] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!id) return
    productsApi.get(id)
      .then((p) => {
        setProduct(p)
        setEditName(p.name)
        setEditDescription(p.description ?? '')
        setEditPrice(String(p.price))
        setEditStock(String(p.stock))
        setEditCategory(p.category)
        setEditImages(p.images.join('\n'))
      })
      .catch(() => setError('商品不存在或加载失败'))
      .finally(() => setLoading(false))
  }, [id])

  const handleSave = async () => {
    if (!product) return
    setSaving(true)
    setSaveError('')
    try {
      const updated = await productsApi.update(product.id, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
        price: parseFloat(editPrice),
        stock: parseInt(editStock),
        category: editCategory.trim(),
        images: editImages.split('\n').map((s) => s.trim()).filter(Boolean),
      })
      setProduct(updated)
      setEditing(false)
    } catch {
      setSaveError('保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async () => {
    if (!product || !confirm('确认下架该商品？')) return
    await productsApi.deactivate(product.id)
    navigate('/dashboard')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400 text-sm">
        加载中...
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <p className="text-gray-500 text-sm">{error || '商品不存在'}</p>
        <Link to="/dashboard" className="text-blue-600 text-sm hover:underline">返回列表</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
        <Link to="/dashboard" className="text-gray-400 hover:text-gray-600 text-sm">
          ← 返回商品列表
        </Link>
        <h1 className="text-lg font-bold text-gray-900">商品详情</h1>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
            {/* Images */}
            <div className="p-6 border-b md:border-b-0 md:border-r border-gray-100">
              {product.images.length > 0 ? (
                <div>
                  <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 mb-3">
                    <img
                      src={product.images[activeImage]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = ''
                        ;(e.target as HTMLImageElement).className = 'hidden'
                      }}
                    />
                  </div>
                  {product.images.length > 1 && (
                    <div className="flex gap-2 flex-wrap">
                      {product.images.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => setActiveImage(i)}
                          className={`w-14 h-14 rounded overflow-hidden border-2 transition-colors ${i === activeImage ? 'border-blue-500' : 'border-gray-200'}`}
                        >
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="aspect-square rounded-lg bg-gray-100 flex items-center justify-center text-gray-300 text-sm">
                  暂无图片
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-6">
              {!editing ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-bold text-gray-900">{product.name}</h2>
                    <span className={`shrink-0 inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${product.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {product.is_active ? '上架中' : '已下架'}
                    </span>
                  </div>

                  <div className="text-2xl font-bold text-blue-600">
                    ¥{Number(product.price).toFixed(2)}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-500">分类</span>
                      <p className="font-medium text-gray-900 mt-0.5">{product.category}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">库存</span>
                      <p className="font-medium text-gray-900 mt-0.5">{product.stock} 件</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500">创建时间</span>
                      <p className="font-medium text-gray-900 mt-0.5">
                        {new Date(product.created_at).toLocaleString('zh-CN')}
                      </p>
                    </div>
                  </div>

                  {product.description && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">商品描述</p>
                      <p className="text-sm text-gray-700 leading-relaxed">{product.description}</p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => setEditing(true)}
                      className="flex-1 bg-blue-600 text-white py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                    >
                      编辑商品
                    </button>
                    {product.is_active && (
                      <button
                        onClick={handleDeactivate}
                        className="px-4 py-2 border border-red-300 text-red-600 rounded-md text-sm font-medium hover:bg-red-50 transition-colors"
                      >
                        下架
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">编辑商品信息</h3>

                  {saveError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
                      {saveError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">商品名称</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">商品描述</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={2}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">价格（元）</label>
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        min="0.01"
                        step="0.01"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">库存</label>
                      <input
                        type="number"
                        value={editStock}
                        onChange={(e) => setEditStock(e.target.value)}
                        min="0"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">分类</label>
                    <input
                      type="text"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">图片 URL（每行一个）</label>
                    <textarea
                      value={editImages}
                      onChange={(e) => setEditImages(e.target.value)}
                      rows={2}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 bg-blue-600 text-white py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? '保存中...' : '保存'}
                    </button>
                    <button
                      onClick={() => { setEditing(false); setSaveError('') }}
                      className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
