interface ProductFilterProps {
  category: string
  sortBy: string
  sortOrder: string
  minPrice: string
  maxPrice: string
  onCategoryChange: (value: string) => void
  onSortByChange: (value: string) => void
  onSortOrderChange: (value: string) => void
  onMinPriceChange: (value: string) => void
  onMaxPriceChange: (value: string) => void
  onReset: () => void
}

const CATEGORIES = ['全部', '电子产品', '服装', '食品', '家居', '图书', '运动']

export function ProductFilter({
  category,
  sortBy,
  sortOrder,
  minPrice,
  maxPrice,
  onCategoryChange,
  onSortByChange,
  onSortOrderChange,
  onMinPriceChange,
  onMaxPriceChange,
  onReset,
}: ProductFilterProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">分类</h3>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat === '全部' ? '' : cat)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                (cat === '全部' && !category) || category === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-gray-300 text-gray-600 hover:border-indigo-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">排序</h3>
        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="flex-1 text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">默认</option>
            <option value="price">价格</option>
            <option value="created_at">上架时间</option>
          </select>
          <select
            value={sortOrder}
            onChange={(e) => onSortOrderChange(e.target.value)}
            className="flex-1 text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="asc">升序</option>
            <option value="desc">降序</option>
          </select>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">价格区间</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
            placeholder="最低价"
            min="0"
            className="w-full text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            placeholder="最高价"
            min="0"
            className="w-full text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <button
        onClick={onReset}
        className="w-full text-sm text-gray-500 border border-gray-300 rounded-md py-1.5 hover:bg-gray-50 transition-colors"
      >
        重置筛选
      </button>
    </div>
  )
}
