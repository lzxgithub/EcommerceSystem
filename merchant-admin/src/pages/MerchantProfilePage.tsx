import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import type { MerchantProfile } from '../types/auth'

export function MerchantProfilePage() {
  const navigate = useNavigate()
  const { shopName, profile, setProfile, clearAuth } = useAuthStore()
  const [data, setData] = useState<MerchantProfile | null>(profile)
  const [editing, setEditing] = useState(false)
  const [editShopName, setEditShopName] = useState('')
  const [editContactName, setEditContactName] = useState('')
  const [editContactPhone, setEditContactPhone] = useState('')
  const [editContactAddress, setEditContactAddress] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!profile)

  useEffect(() => {
    authApi.getProfile()
      .then((p) => {
        setData(p)
        setProfile(p)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [setProfile])

  const startEdit = () => {
    setEditShopName(data?.shop_name ?? '')
    setEditContactName(data?.contact_name ?? '')
    setEditContactPhone(data?.contact_phone ?? '')
    setEditContactAddress(data?.contact_address ?? '')
    setEditing(true)
    setError('')
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const updated = await authApi.updateProfile({
        shop_name: editShopName.trim() || undefined,
        contact_name: editContactName.trim() || undefined,
        contact_phone: editContactPhone.trim() || undefined,
        contact_address: editContactAddress.trim() || undefined,
      })
      setData(updated)
      setProfile(updated)
      setEditing(false)
    } catch {
      setError('保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    try { await authApi.logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">商家后台</h1>
          <p className="text-xs text-gray-500">{shopName}</p>
        </div>
        <nav className="flex items-center gap-4">
          <Link to="/products" className="text-sm text-gray-600 hover:text-blue-600">商品管理</Link>
          <Link to="/orders" className="text-sm text-gray-600 hover:text-blue-600">订单管理</Link>
          <Link to="/profile" className="text-sm font-medium text-blue-600">店铺资料</Link>
          <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-700">退出</button>
        </nav>
      </header>

      <main className="max-w-lg mx-auto px-6 py-8">
        <h2 className="text-base font-semibold text-gray-800 mb-6">店铺资料</h2>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 text-sm">加载中...</div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-5">
            {!editing ? (
              <>
                <div className="space-y-4">
                  <InfoRow label="邮箱" value={data?.email} />
                  <InfoRow label="店铺名称" value={data?.shop_name} />
                  <InfoRow label="联系人" value={data?.contact_name ?? '未填写'} />
                  <InfoRow label="联系电话" value={data?.contact_phone ?? '未填写'} />
                  <InfoRow label="联系地址" value={data?.contact_address ?? '未填写'} />
                </div>
                <button
                  onClick={startEdit}
                  className="w-full bg-blue-600 text-white py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  编辑资料
                </button>
              </>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-gray-800">编辑店铺资料</h3>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">{error}</div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">店铺名称</label>
                    <input
                      type="text"
                      value={editShopName}
                      onChange={(e) => setEditShopName(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">联系人姓名</label>
                    <input
                      type="text"
                      value={editContactName}
                      onChange={(e) => setEditContactName(e.target.value)}
                      placeholder="请输入联系人姓名"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">联系电话</label>
                    <input
                      type="tel"
                      value={editContactPhone}
                      onChange={(e) => setEditContactPhone(e.target.value)}
                      placeholder="请输入联系电话"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">联系地址</label>
                    <textarea
                      value={editContactAddress}
                      onChange={(e) => setEditContactAddress(e.target.value)}
                      placeholder="请输入联系地址"
                      rows={2}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                  >
                    {saving ? '保存中...' : '保存'}
                  </button>
                  <button
                    onClick={() => { setEditing(false); setError('') }}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                  >
                    取消
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-4">
      <span className="text-sm text-gray-500 w-20 shrink-0">{label}</span>
      <span className="text-sm text-gray-900">{value ?? '-'}</span>
    </div>
  )
}
