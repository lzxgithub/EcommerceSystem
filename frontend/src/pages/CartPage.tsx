import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { cartApi } from '../api/cart'

export function CartPage() {
  const navigate = useNavigate()
  const { items, removeItem, updateQuantity, totalAmount } = useCartStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const loadFromDB = useCartStore((s) => s.loadFromDB)

  const handleUpdateQuantity = async (productId: string, quantity: number) => {
    updateQuantity(productId, quantity)
    if (accessToken) {
      try {
        if (quantity <= 0) {
          await cartApi.removeItem(productId)
        } else {
          await cartApi.upsertItem({ product_id: productId, quantity })
        }
      } catch {
        await loadFromDB()
      }
    }
  }

  const handleRemove = async (productId: string) => {
    removeItem(productId)
    if (accessToken) {
      try {
        await cartApi.removeItem(productId)
      } catch {
        await loadFromDB()
      }
    }
  }

  const handleCheckout = () => {
    if (!accessToken) {
      navigate('/login')
      return
    }
    navigate('/checkout')
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <p className="text-gray-500 text-lg mb-4">购物车是空的</p>
        <button
          onClick={() => navigate('/')}
          className="text-indigo-600 hover:underline text-sm"
        >
          去购物
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-xl font-bold text-gray-900 mb-6">购物车</h1>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.productId}
            className="flex items-center gap-4 bg-white border border-gray-200 rounded-lg p-4"
          >
            {item.imageUrl && (
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="w-16 h-16 object-cover rounded"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{item.productName}</p>
              <p className="text-sm text-indigo-600 font-semibold mt-0.5">
                ¥{Number(item.price).toFixed(2)}
              </p>
            </div>

            <div className="flex items-center border border-gray-300 rounded-md">
              <button
                onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                className="px-2 py-1 text-gray-600 hover:bg-gray-50 transition-colors text-sm"
              >
                -
              </button>
              <span className="px-3 py-1 text-sm font-medium border-x border-gray-300">
                {item.quantity}
              </span>
              <button
                onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                className="px-2 py-1 text-gray-600 hover:bg-gray-50 transition-colors text-sm"
              >
                +
              </button>
            </div>

            <span className="text-sm font-semibold text-gray-900 w-20 text-right">
              ¥{(Number(item.price) * item.quantity).toFixed(2)}
            </span>

            <button
              onClick={() => handleRemove(item.productId)}
              className="text-gray-400 hover:text-red-500 transition-colors text-sm"
            >
              删除
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">共 {items.reduce((s, i) => s + i.quantity, 0)} 件商品</span>
          <span className="text-xl font-bold text-indigo-600">
            合计：¥{totalAmount().toFixed(2)}
          </span>
        </div>
        <button
          onClick={handleCheckout}
          className="w-full bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          去结算
        </button>
      </div>
    </div>
  )
}
