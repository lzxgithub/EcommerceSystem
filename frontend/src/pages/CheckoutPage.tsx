import { useState, FormEvent, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { ordersApi } from '../api/orders'
import { cartApi } from '../api/cart'
import type { ShippingAddress } from '../types/order'

interface FormErrors {
  name?: string
  phone?: string
  address?: string
  city?: string
  zip?: string
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const items = useCartStore((s) => s.items)
  const totalAmount = useCartStore((s) => s.totalAmount)
  const clearCart = useCartStore((s) => s.clearCart)
  const profile = useAuthStore((s) => s.profile)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (profile) {
      if (profile.name) setName(profile.name)
      if (profile.phone) setPhone(profile.phone)
      if (profile.address) setAddress(profile.address)
    }
  }, [profile])

  const validate = (): boolean => {
    const newErrors: FormErrors = {}
    if (!name.trim()) newErrors.name = '请输入收货人姓名'
    if (!/^1[3-9]\d{9}$/.test(phone)) newErrors.phone = '请输入有效的手机号'
    if (!address.trim()) newErrors.address = '请输入详细地址'
    if (!city.trim()) newErrors.city = '请输入城市'
    if (!/^\d{6}$/.test(zip)) newErrors.zip = '请输入 6 位邮政编码'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (items.length === 0) {
      setServerError('购物车为空')
      return
    }
    if (!validate()) return

    const shippingAddress: ShippingAddress = { name, phone, address, city, zip }

    setLoading(true)
    setServerError('')
    try {
      const order = await ordersApi.createOrder({
        items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
        shipping_address: shippingAddress,
      })
      clearCart()
      try { await cartApi.clearCart() } catch { /* non-critical */ }
      navigate(`/payment/${order.id}`)
    } catch {
      setServerError('下单失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-gray-500 text-lg">购物车为空</p>
        <button
          onClick={() => navigate('/cart')}
          className="mt-4 text-indigo-600 hover:underline text-sm"
        >
          返回购物车
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-xl font-bold text-gray-900 mb-6">确认订单</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-base font-semibold text-gray-800 mb-4">购物车商品</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-3"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-14 h-14 object-cover rounded"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    ¥{Number(item.price).toFixed(2)} x {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-indigo-600">
                  ¥{(Number(item.price) * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-between items-center border-t border-gray-200 pt-4">
            <span className="font-semibold text-gray-900">合计</span>
            <span className="text-xl font-bold text-indigo-600">
              ¥{totalAmount().toFixed(2)}
            </span>
          </div>
        </div>

        <div>
          <h2 className="text-base font-semibold text-gray-800 mb-4">收货地址</h2>

          {serverError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">收货人</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.name ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">手机号</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.phone ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">城市</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.city ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.city && <p className="mt-1 text-xs text-red-500">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">详细地址</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.address ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">邮政编码</label>
              <input
                type="text"
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.zip ? 'border-red-400' : 'border-gray-300'}`}
                maxLength={6}
              />
              {errors.zip && <p className="mt-1 text-xs text-red-500">{errors.zip}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? '提交中...' : '提交订单'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
