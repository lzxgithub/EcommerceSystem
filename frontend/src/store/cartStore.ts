import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { cartApi } from '../api/cart'
import { useAuthStore } from './authStore'

export interface CartItem {
  productId: string
  productName: string
  price: number
  quantity: number
  imageUrl: string
}

interface CartState {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  totalAmount: () => number
  totalItems: () => number
  syncWithDB: () => Promise<void>
  loadFromDB: () => Promise<void>
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => {
        const existing = get().items.find((i) => i.productId === item.productId)
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.productId === item.productId
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
          })
        } else {
          set({ items: [...get().items, item] })
        }
      },
      removeItem: (productId) =>
        set({ items: get().items.filter((i) => i.productId !== productId) }),
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, quantity } : i
          ),
        })
      },
      clearCart: () => set({ items: [] }),
      totalAmount: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      syncWithDB: async () => {
        const { accessToken } = useAuthStore.getState()
        if (!accessToken) return
        const localItems = get().items
        if (localItems.length === 0) {
          const dbCart = await cartApi.getCart()
          set({
            items: dbCart.items.map((i) => ({
              productId: i.product_id,
              productName: i.product_name,
              price: Number(i.price),
              quantity: i.quantity,
              imageUrl: i.image_url,
            })),
          })
          return
        }
        const syncItems = localItems.map((i) => ({
          product_id: i.productId,
          quantity: i.quantity,
        }))
        const dbCart = await cartApi.syncCart(syncItems)
        set({
          items: dbCart.items.map((i) => ({
            productId: i.product_id,
            productName: i.product_name,
            price: Number(i.price),
            quantity: i.quantity,
            imageUrl: i.image_url,
          })),
        })
      },

      loadFromDB: async () => {
        const { accessToken } = useAuthStore.getState()
        if (!accessToken) return
        const dbCart = await cartApi.getCart()
        set({
          items: dbCart.items.map((i) => ({
            productId: i.product_id,
            productName: i.product_name,
            price: Number(i.price),
            quantity: i.quantity,
            imageUrl: i.image_url,
          })),
        })
      },
    }),
    {
      name: 'cart-storage',
    }
  )
)
