'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/utils/api';
import { formatDate } from '@/utils/format';
import toast from 'react-hot-toast';

interface Campaign {
  id: string; name: string; slug: string; description: string;
  bannerUrl: string; startDate: string; endDate: string; isActive: boolean;
}

const EMPTY = { name: '', description: '', bannerUrl: '', startDate: '', endDate: '' };

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/campaigns');
      setCampaigns(res.data.campaigns || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setShowForm(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setForm({
      name: c.name, description: c.description, bannerUrl: c.bannerUrl,
      startDate: c.startDate?.slice(0, 10) || '', endDate: c.endDate?.slice(0, 10) || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/campaigns/${editing.id}`, form);
        toast.success('Đã cập nhật chiến dịch.');
      } else {
        await api.post('/admin/campaigns', form);
        toast.success('Đã tạo chiến dịch.');
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Lỗi khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: Campaign) => {
    try {
      await api.put(`/admin/campaigns/${c.id}`, { isActive: !c.isActive });
      load();
    } catch {
      toast.error('Cập nhật thất bại.');
    }
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm('Xóa chiến dịch này?')) return;
    try {
      await api.delete(`/admin/campaigns/${id}`);
      toast.success('Đã xóa chiến dịch.');
      load();
    } catch {
      toast.error('Xóa thất bại.');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-gray-900">Quản lý chiến dịch</h1>
        <button onClick={openCreate} className="btn-primary">+ Tạo chiến dịch</button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-gray-100 animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className={`card flex items-center justify-between gap-4 ${!c.isActive ? 'opacity-60' : ''}`}>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-gray-900">{c.name}</h3>
                  <span className="font-mono text-xs text-gray-400">/{c.slug}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {c.isActive ? 'Đang chạy' : 'Tắt'}
                  </span>
                </div>
                {c.description && <p className="text-sm text-gray-600 mb-1">{c.description}</p>}
                <p className="text-xs text-gray-400">
                  {formatDate(c.startDate)} → {formatDate(c.endDate)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleActive(c)} className="text-xs border border-gray-200 rounded-lg px-2 py-1 hover:bg-gray-50">
                  {c.isActive ? 'Tắt' : 'Bật'}
                </button>
                <button onClick={() => openEdit(c)} className="text-xs text-primary-600 hover:underline">Sửa</button>
                <button onClick={() => deleteCampaign(c.id)} className="text-xs text-red-500 hover:underline">Xóa</button>
              </div>
            </div>
          ))}
          {campaigns.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-2">🎉</div>
              <p>Chưa có chiến dịch nào.</p>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-bold text-lg">{editing ? 'Sửa chiến dịch' : 'Tạo chiến dịch'}</h2>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên chiến dịch *</label>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Khuyến mãi 30/4" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea className="input min-h-[60px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Banner URL</label>
                <input className="input" type="url" placeholder="https://..." value={form.bannerUrl} onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày bắt đầu *</label>
                  <input type="date" className="input" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày kết thúc *</label>
                  <input type="date" className="input" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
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
