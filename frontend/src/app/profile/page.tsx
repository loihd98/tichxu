'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/api';
import { formatVnd, formatNumber } from '@/utils/format';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', phone: '', zaloPhone: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      setForm({ name: user.name, phone: user.phone || '', zaloPhone: user.zaloPhone || '' });
    }
  }, [user]);

  if (loading || !user) return null;

  const totalXu = (user.xuBalance?.tiktokXu || 0) + (user.xuBalance?.shopeeXu || 0) + (user.xuBalance?.generalXu || 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      await refreshUser();
      toast.success('Đã cập nhật hồ sơ.');
    } catch {
      toast.error('Cập nhật thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      toast.error('Mật khẩu mới không khớp.');
      return;
    }
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
      router.push('/auth/login');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Đổi mật khẩu thất bại.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-black text-gray-900 mb-6">Tài khoản của tôi</h1>

        {/* Xu balance cards */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: 'TikTok Xu', value: user.xuBalance?.tiktokXu || 0, icon: '🎵', color: 'from-pink-500 to-red-500' },
            { label: 'Shopee Xu', value: user.xuBalance?.shopeeXu || 0, icon: '🛒', color: 'from-orange-500 to-red-500' },
            { label: 'Tổng xu', value: totalXu, icon: '⭐', color: 'from-yellow-400 to-orange-500' },
          ].map((item) => (
            <div key={item.label} className={`rounded-2xl bg-gradient-to-r ${item.color} text-white p-4 text-center`}>
              <div className="text-2xl mb-1">{item.icon}</div>
              <div className="text-2xl font-black">{formatNumber(item.value)}</div>
              <div className="text-xs opacity-80">{item.label}</div>
            </div>
          ))}
        </div>

        <Link href="/profile/orders" className="flex items-center justify-between card mb-8 hover:shadow-md transition">
          <div>
            <div className="font-bold text-gray-900">Lịch sử mua xu</div>
            <div className="text-sm text-gray-500 mt-0.5">Xem tất cả giao dịch của bạn</div>
          </div>
          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>

        {/* Profile form */}
        <div className="card mb-6">
          <h2 className="font-bold text-gray-900 mb-4">Thông tin cá nhân</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Họ tên</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <input className="input bg-gray-50" value={user.email} disabled />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label>
              <input className="input" type="tel" placeholder="0901234567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Số Zalo</label>
              <input className="input" type="tel" placeholder="0901234567" value={form.zaloPhone} onChange={(e) => setForm({ ...form, zaloPhone: e.target.value })} />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>

        {/* Change password */}
        <div className="card">
          <h2 className="font-bold text-gray-900 mb-4">Đổi mật khẩu</h2>
          <form onSubmit={handleChangePw} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu hiện tại</label>
              <input type="password" className="input" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required minLength={8} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu mới</label>
              <input type="password" className="input" placeholder="Ít nhất 8 ký tự" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required minLength={8} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Xác nhận mật khẩu mới</label>
              <input type="password" className="input" value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} required minLength={8} />
            </div>
            <button type="submit" disabled={savingPw} className="btn-secondary">
              {savingPw ? 'Đang đổi...' : 'Đổi mật khẩu'}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
