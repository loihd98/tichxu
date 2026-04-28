'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/utils/api';
import { formatVnd, formatDate } from '@/utils/format';
import toast from 'react-hot-toast';

interface Campaign { id: string; name: string; slug: string; description: string; bannerUrl: string; startDate: string; endDate: string; isActive: boolean; }
interface Voucher {
  id: string; code: string; name: string; description: string;
  discountType: 'PERCENT' | 'FIXED'; discountValue: number;
  minOrderVnd: number; maxDiscountVnd: number;
  totalUsage: number; usageCount: number; maxPerUser: number;
  isActive: boolean; isPublic: boolean; expiresAt: string | null;
  campaignId: string | null; campaign?: { name: string };
}

const EMPTY_VOUCHER = {
  code: '', name: '', description: '', discountType: 'PERCENT' as const, discountValue: 10,
  minOrderVnd: 0, maxDiscountVnd: 0, totalUsage: 0, maxPerUser: 1,
  isPublic: true, expiresAt: '', campaignId: '',
};

export default function AdminVouchersPage() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [form, setForm] = useState(EMPTY_VOUCHER);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, cRes] = await Promise.all([api.get('/admin/vouchers'), api.get('/admin/campaigns')]);
      setVouchers(vRes.data.vouchers || []);
      setCampaigns(cRes.data.campaigns || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_VOUCHER);
    setShowForm(true);
  };

  const openEdit = (v: Voucher) => {
    setEditing(v);
    setForm({
      code: v.code, name: v.name, description: v.description,
      discountType: v.discountType, discountValue: v.discountValue,
      minOrderVnd: v.minOrderVnd, maxDiscountVnd: v.maxDiscountVnd,
      totalUsage: v.totalUsage, maxPerUser: v.maxPerUser,
      isPublic: v.isPublic, expiresAt: v.expiresAt ? v.expiresAt.slice(0, 10) : '',
      campaignId: v.campaignId || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...form,
        expiresAt: form.expiresAt || null,
        campaignId: form.campaignId || null,
        totalUsage: form.totalUsage || null,
      };
      if (editing) {
        await api.put(`/admin/vouchers/${editing.id}`, body);
        toast.success('Đã cập nhật voucher.');
      } else {
        await api.post('/admin/vouchers', body);
        toast.success('Đã tạo voucher.');
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Lỗi khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  const deleteVoucher = async (id: string) => {
    if (!confirm('Xóa voucher này?')) return;
    try {
      await api.delete(`/admin/vouchers/${id}`);
      toast.success('Đã xóa voucher.');
      load();
    } catch {
      toast.error('Xóa thất bại.');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-gray-900">Quản lý Voucher</h1>
        <button onClick={openCreate} className="btn-primary">+ Thêm voucher</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-gray-100">
              {['Mã', 'Tên', 'Giảm', 'Đã dùng', 'Chiến dịch', 'Hết hạn', 'Trạng thái', ''].map((h) => (
                <th key={h} className="pb-3 text-left font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-8 text-center text-gray-400">Đang tải...</td></tr>
            ) : vouchers.length === 0 ? (
              <tr><td colSpan={8} className="py-8 text-center text-gray-400">Chưa có voucher.</td></tr>
            ) : vouchers.map((v) => (
              <tr key={v.id} className={`border-b border-gray-50 hover:bg-gray-50 ${!v.isActive ? 'opacity-50' : ''}`}>
                <td className="py-3 font-mono font-bold text-primary-600">{v.code}</td>
                <td className="py-3">
                  <div className="font-medium">{v.name}</div>
                  {!v.isPublic && <span className="text-xs text-gray-400">Riêng tư</span>}
                </td>
                <td className="py-3 font-semibold text-green-700">
                  {v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                </td>
                <td className="py-3 text-gray-600">
                  {v.usageCount}{v.totalUsage ? `/${v.totalUsage}` : ''}
                </td>
                <td className="py-3 text-xs text-gray-400">{v.campaign?.name || '—'}</td>
                <td className="py-3 text-xs text-gray-400">{v.expiresAt ? formatDate(v.expiresAt) : '—'}</td>
                <td className="py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${v.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {v.isActive ? 'Kích hoạt' : 'Tắt'}
                  </span>
                </td>
                <td className="py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(v)} className="text-xs text-primary-600 hover:underline">Sửa</button>
                    <button onClick={() => deleteVoucher(v.id)} className="text-xs text-red-500 hover:underline">Xóa</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl my-8">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-bold text-lg">{editing ? 'Sửa voucher' : 'Thêm voucher'}</h2>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mã voucher *</label>
                  <input className="input font-mono uppercase" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="SALE30" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tên *</label>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại giảm *</label>
                  <select className="input" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as any })}>
                    <option value="PERCENT">Phần trăm (%)</option>
                    <option value="FIXED">Số tiền (VNĐ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giá trị *</label>
                  <input type="number" min={1} className="input" required value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: +e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Đơn tối thiểu (VNĐ)</label>
                  <input type="number" min={0} step={1000} className="input" value={form.minOrderVnd} onChange={(e) => setForm({ ...form, minOrderVnd: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giảm tối đa (VNĐ)</label>
                  <input type="number" min={0} step={1000} className="input" value={form.maxDiscountVnd} onChange={(e) => setForm({ ...form, maxDiscountVnd: +e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giới hạn tổng dùng</label>
                  <input type="number" min={0} className="input" placeholder="0 = không giới hạn" value={form.totalUsage} onChange={(e) => setForm({ ...form, totalUsage: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mỗi user tối đa</label>
                  <input type="number" min={1} className="input" value={form.maxPerUser} onChange={(e) => setForm({ ...form, maxPerUser: +e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hết hạn</label>
                  <input type="date" className="input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Chiến dịch</label>
                  <select className="input" value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })}>
                    <option value="">Không có</option>
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} className="rounded" />
                Hiển thị công khai trên trang voucher
              </label>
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
