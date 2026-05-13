import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { productsApi } from '../api/products'
import type { ProductSearchResponse } from '../types/product'
import { ProductGrid } from '../components/product/ProductGrid'
import { Pagination } from '../components/common/Pagination'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const page = Number(searchParams.get('page') ?? '1')

  const [data, setData] = useState<ProductSearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!query) return
    setLoading(true)
    setError(null)
    productsApi
      .searchProducts(query, page, 12)
      .then(setData)
      .catch(() => setError('搜索失败，请稍后重试'))
      .finally(() => setLoading(false))
  }, [query, page])

  const handlePageChange = (newPage: number) => {
    setSearchParams({ q: query, page: String(newPage) })
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">
          搜索结果：<span className="text-indigo-600">"{query}"</span>
        </h1>
        {data && (
          <p className="text-sm text-gray-500 mt-1">共找到 {data.total} 件商品</p>
        )}
      </div>

      <ProductGrid
        products={data?.items ?? []}
        loading={loading}
        error={error}
      />

      {data && (
        <Pagination
          currentPage={data.page}
          totalPages={data.total_pages}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  )
}
