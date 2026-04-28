'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/utils/api';
import { formatVnd, formatNumber, XU_TYPE_MAP } from '@/utils/format';
import toast from 'react-hot-toast';

interface XuPackage {
  id: string;
  name: string;
  description: string;
  xuAmount: number;
  bonusXu: number;
  priceVnd: number;
  xuType: 'TIKTOK' | 'SHOPEE' | 'GENERAL';
  isActive: boolean;
  isPopular: boolean;
  sortOrder: number;
}

const EMPTY: Omit<XuPackage, 'id' | 'isActive' | 'isPopular' | 'sortOrder'> & { sortOrder: number; isPopular: boolean } = {
  name: '', description: '', xuAmount: 100, bonusXu: 0, priceVnd: 10000, xuType: 'TIKTOK', sortOrder: 0, isPopular: false,
};

export default function AdminXuPackagesPage() {
  const [packages, setPackages] = useState<XuPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<XuPackage | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/xu-packages');
      setPackages(res.data.packages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY as any);
    setShowForm(true);
  };

  const openEdit = (pkg: XuPackage) => {
    setEditing(pkg);
    setForm({ name: pkg.name, description: pkg.description, xuAmount: pkg.xuAmount, bonusXu: pkg.bonusXu, priceVnd: pkg.priceVnd, xuType: pkg.xuType, sortOrder: pkg.sortOrder, isPopular: pkg.isPopular });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/xu-packages/${editing.id}`, form);
        toast.success('Đã cập nhật gói xu.');
      } else {
        await api.post('/admin/xu-packages', form);
        toast.success('Đã tạo gói xu mới.');
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Lỗi khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (pkg: XuPackage) => {
    try {
      await api.put(`/admin/xu-packages/${pkg.id}`, { ...pkg, isActive: !pkg.isActive });
      load();
    } catch {
      toast.error('Cập nhật thất bại.');
    }
  };

  const deletePkg = async (id: string) => {
    if (!confirm('Xóa gói xu này?')) return;
    try {
      await api.delete(`/admin/xu-packages/${id}`);
      toast.success('Đã xóa gói xu.');
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Xóa thất bại.');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-gray-900">Quản lý gói xu</h1>
        <button onClick={openCreate} className="btn-primary">+ Thêm gói xu</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-gray-100">
              {['Tên gói', 'Loại', 'Xu', 'Giá', 'Phổ biến', 'Kích hoạt', ''].map((h) => (
                <th key={h} className="pb-3 text-left font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Đang tải...</td></tr>
            ) : packages.map((pkg) => {
              const typeInfo = XU_TYPE_MAP[pkg.xuType];
              return (
                <tr key={pkg.id} className={`border-b border-gray-50 hover:bg-gray-50 ${!pkg.isActive ? 'opacity-50' : ''}`}>
                  <td className="py-3">
                    <div className="font-semibold">{pkg.name}</div>
                    {pkg.description && <div className="text-xs text-gray-400">{pkg.description}</div>}
                  </td>
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white bg-gradient-to-r ${typeInfo.color}`}>
                      {typeInfo.icon} {typeInfo.label}
                    </span>
                  </td>
                  <td className="py-3 font-mono">
                    {formatNumber(pkg.xuAmount)}
                    {pkg.bonusXu > 0 && <span className="text-xs text-green-600 ml-1">+{formatNumber(pkg.bonusXu)}</span>}
                  </td>
                  <td className="py-3 font-bold">{formatVnd(pkg.priceVnd)}</td>
                  <td className="py-3 text-center">{pkg.isPopular ? '⭐' : '—'}</td>
                  <td className="py-3">
                    <button onClick={() => toggleActive(pkg)} className={`rounded-full px-3 py-1 text-xs font-semibold ${pkg.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {pkg.isActive ? 'Bật' : 'Tắt'}
                    </button>
                  </td>
                  <td className="py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(pkg)} className="text-xs text-primary-600 hover:underline">Sửa</button>
                      <button onClick={() => deletePkg(pkg.id)} className="text-xs text-red-500 hover:underline">Xóa</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-bold text-lg">{editing ? 'Sửa gói xu' : 'Thêm gói xu'}</h2>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên gói *</label>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Số xu *</label>
                  <input type="number" min={1} className="input" required value={form.xuAmount} onChange={(e) => setForm({ ...form, xuAmount: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Xu thưởng</label>
                  <input type="number" min={0} className="input" value={form.bonusXu} onChange={(e) => setForm({ ...form, bonusXu: +e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giá (VNĐ) *</label>
                  <input type="number" min={1000} step={1000} className="input" required value={form.priceVnd} onChange={(e) => setForm({ ...form, priceVnd: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại xu *</label>
                  <select className="input" value={form.xuType} onChange={(e) => setForm({ ...form, xuType: e.target.value as any })}>
                    <option value="TIKTOK">TikTok</option>
                    <option value="SHOPEE">Shopee</option>
                    <option value="GENERAL">Chung</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} className="rounded" />
                  Gói phổ biến (⭐)
                </label>
                <div>
                  <input type="number" min={0} className="input w-24" placeholder="Thứ tự" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: +e.target.value })} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Đang lưu...' : 'Lưu'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
