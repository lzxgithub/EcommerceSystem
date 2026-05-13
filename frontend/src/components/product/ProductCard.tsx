import { Link, useNavigate } from 'react-router-dom'
import type { Product } from '../../types/product'
import { useCartStore } from '../../store/cartStore'
import { useAuthStore } from '../../store/authStore'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate()
  const addItem = useCartStore((s) => s.addItem)
  const accessToken = useAuthStore((s) => s.accessToken)

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.images[0] ?? '',
    })
  }

  const handleBuyNow = () => {
    if (!accessToken) {
      navigate('/login')
      return
    }
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.images[0] ?? '',
    })
    navigate('/checkout')
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <Link to={`/products/${product.id}`}>
        <div className="aspect-square bg-gray-100 overflow-hidden">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
              暂无图片
            </div>
          )}
        </div>
      </Link>

      <div className="p-4">
        <Link to={`/products/${product.id}`}>
          <h3 className="text-sm font-medium text-gray-900 line-clamp-2 hover:text-indigo-600 transition-colors">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-gray-500 mt-1">{product.category}</p>

        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-bold text-indigo-600">
            ¥{Number(product.price).toFixed(2)}
          </span>
          <span className="text-xs text-gray-400">库存 {product.stock}</span>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="flex-1 border border-indigo-600 text-indigo-600 text-sm py-2 rounded-md hover:bg-indigo-50 transition-colors disabled:border-gray-300 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            {product.stock === 0 ? '已售罄' : '加入购物车'}
          </button>
          {product.stock > 0 && (
            <button
              onClick={handleBuyNow}
              className="flex-1 bg-indigo-600 text-white text-sm py-2 rounded-md hover:bg-indigo-700 transition-colors"
            >
              立即购买
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
