import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import type { UserProfile } from '../types/auth'

export function ProfilePage() {
  const navigate = useNavigate()
  const { profile, setProfile } = useAuthStore()
  const [data, setData] = useState<UserProfile | null>(profile)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editAddress, setEditAddress] = useState('')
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
    setEditName(data?.name ?? '')
    setEditPhone(data?.phone ?? '')
    setEditAddress(data?.address ?? '')
    setEditing(true)
    setError('')
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const updated = await authApi.updateProfile({
        name: editName.trim() || undefined,
        phone: editPhone.trim() || undefined,
        address: editAddress.trim() || undefined,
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

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32 text-gray-400 text-sm">
        加载中...
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <h1 className="text-xl font-bold text-gray-900 mb-6">个人资料</h1>

      <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-5">
        {!editing ? (
          <>
            <div className="space-y-4">
              <InfoRow label="用户名" value={data?.username} />
              <InfoRow label="邮箱" value={data?.email} />
              <InfoRow label="姓名" value={data?.name ?? '未填写'} />
              <InfoRow label="手机号" value={data?.phone ?? '未填写'} />
              <InfoRow label="收货地址" value={data?.address ?? '未填写'} />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={startEdit}
                className="flex-1 bg-indigo-600 text-white py-2 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                编辑资料
              </button>
              <button
                onClick={() => navigate('/account/password')}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                修改密码
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-base font-semibold text-gray-800">编辑资料</h2>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">姓名</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="请输入真实姓名"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">手机号</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="请输入手机号"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">收货地址</label>
                <textarea
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="省/市/区/详细地址"
                  rows={2}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-indigo-600 text-white py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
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
