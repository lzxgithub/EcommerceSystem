import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProduct } from '../hooks/useProducts'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { product, loading, error } = useProduct(id ?? '')
  const addItem = useCartStore((s) => s.addItem)
  const accessToken = useAuthStore((s) => s.accessToken)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const handleBuyNow = () => {
    if (!accessToken) {
      navigate('/login')
      return
    }
    if (!product) return
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      imageUrl: product.images[0] ?? '',
    })
    navigate('/checkout')
  }

  const handleAddToCart = () => {
    if (!product) return
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      imageUrl: product.images[0] ?? '',
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="text-center py-32 text-red-500">
        <p>{error ?? '商品不存在'}</p>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
            {product.images[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400">
                暂无图片
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.slice(1).map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  alt={`${product.name} ${idx + 2}`}
                  className="w-16 h-16 object-cover rounded border border-gray-200 shrink-0"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
              {product.category}
            </span>
            <h1 className="text-2xl font-bold text-gray-900 mt-2">{product.name}</h1>
          </div>

          <p className="text-3xl font-bold text-indigo-600">¥{Number(product.price).toFixed(2)}</p>

          <p className="text-gray-600 text-sm leading-relaxed">{product.description}</p>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">库存：</span>
            <span className={product.stock > 0 ? 'text-green-600' : 'text-red-500'}>
              {product.stock > 0 ? `${product.stock} 件` : '已售罄'}
            </span>
          </div>

          {product.stock > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">数量：</span>
              <div className="flex items-center border border-gray-300 rounded-md">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  -
                </button>
                <span className="px-4 py-2 text-sm font-medium border-x border-gray-300">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="px-3 py-2 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className="flex-1 border border-indigo-600 text-indigo-600 py-3 rounded-md text-sm font-medium hover:bg-indigo-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {added ? '已加入购物车' : '加入购物车'}
            </button>
            <button
              onClick={handleBuyNow}
              disabled={product.stock === 0}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              立即购买
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
