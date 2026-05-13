import { useState, useEffect, useCallback } from 'react'
import { productsApi } from '../api/products'
import type { Product, ProductListResponse, ProductListParams } from '../types/product'

export function useProducts(params?: ProductListParams) {
  const [data, setData] = useState<ProductListResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const paramsKey = JSON.stringify(params)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await productsApi.getProducts(params)
      setData(result)
    } catch {
      setError('获取商品列表失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  return { data, loading, error, refetch: fetchProducts }
}

export function useProduct(id: string) {
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError(null)
    productsApi
      .getProduct(id)
      .then(setProduct)
      .catch(() => setError('获取商品详情失败'))
      .finally(() => setLoading(false))
  }, [id])

  return { product, loading, error }
}
