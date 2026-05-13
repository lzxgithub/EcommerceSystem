import { useState } from 'react'
import { useProducts } from '../hooks/useProducts'
import { ProductGrid } from '../components/product/ProductGrid'
import { ProductFilter } from '../components/product/ProductFilter'
import { Pagination } from '../components/common/Pagination'

export function HomePage() {
  const [page, setPage] = useState(1)
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [sortOrder, setSortOrder] = useState('asc')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const { data, loading, error } = useProducts({
    page,
    page_size: 12,
    category: category || undefined,
    sort_by: sortBy || undefined,
    sort_order: sortOrder || undefined,
    min_price: minPrice ? Number(minPrice) : undefined,
    max_price: maxPrice ? Number(maxPrice) : undefined,
  })

  const handleReset = () => {
    setCategory('')
    setSortBy('')
    setSortOrder('asc')
    setMinPrice('')
    setMaxPrice('')
    setPage(1)
  }

  const handleCategoryChange = (value: string) => {
    setCategory(value)
    setPage(1)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <ProductFilter
            category={category}
            sortBy={sortBy}
            sortOrder={sortOrder}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onCategoryChange={handleCategoryChange}
            onSortByChange={(v) => { setSortBy(v); setPage(1) }}
            onSortOrderChange={(v) => { setSortOrder(v); setPage(1) }}
            onMinPriceChange={(v) => { setMinPrice(v); setPage(1) }}
            onMaxPriceChange={(v) => { setMaxPrice(v); setPage(1) }}
            onReset={handleReset}
          />
        </aside>

        <main className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold text-gray-900">全部商品</h1>
            {data && (
              <span className="text-sm text-gray-500">共 {data.total} 件商品</span>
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
              onPageChange={setPage}
            />
          )}
        </main>
      </div>
    </div>
  )
}
