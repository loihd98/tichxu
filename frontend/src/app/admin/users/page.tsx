'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/utils/api';
import { formatDateTime, formatNumber } from '@/utils/format';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface User {
  id: string; name: string; email: string; role: 'USER' | 'ADMIN';
  isActive: boolean; phone: string | null; zaloPhone: string | null;
  createdAt: string;
  xuBalance?: { tiktokXu: number; shopeeXu: number; generalXu: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page.toString(), limit: '20' });
      if (search) params.set('search', search);
      const res = await api.get(`/admin/users?${params}`);
      setUsers(res.data.users || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, search]);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (user: User) => {
    try {
      await api.put(`/admin/users/${user.id}/toggle-active`);
      toast.success(`Đã ${user.isActive ? 'khóa' : 'mở khóa'} tài khoản.`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Thao tác thất bại.');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-gray-900">
          Người dùng <span className="text-gray-400 text-lg font-semibold">({formatNumber(pagination.total)})</span>
        </h1>
      </div>

      <div className="mb-4">
        <input
          className="input sm:w-72"
          placeholder="Tìm tên, email..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
        />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-gray-100">
              {['Người dùng', 'Xu', 'Điện thoại', 'Vai trò', 'Tham gia', 'Trạng thái', ''].map((h) => (
                <th key={h} className="pb-3 text-left font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Đang tải...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Không tìm thấy người dùng.</td></tr>
            ) : users.map((u) => {
              const totalXu = (u.xuBalance?.tiktokXu || 0) + (u.xuBalance?.shopeeXu || 0) + (u.xuBalance?.generalXu || 0);
              return (
                <tr key={u.id} className={`border-b border-gray-50 hover:bg-gray-50 ${!u.isActive ? 'opacity-60' : ''}`}>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-primary-100 flex items-center justify-center text-xs font-bold text-primary-700">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold">{u.name}</div>
                        <div className="text-xs text-gray-400">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="font-mono text-sm">
                      <div className="text-pink-600">🎵 {formatNumber(u.xuBalance?.tiktokXu || 0)}</div>
                      <div className="text-orange-600">🛒 {formatNumber(u.xuBalance?.shopeeXu || 0)}</div>
                    </div>
                  </td>
                  <td className="py-3 text-gray-600 text-xs">
                    <div>{u.phone || '—'}</div>
                    {u.zaloPhone && <div className="text-blue-600">Zalo: {u.zaloPhone}</div>}
                  </td>
                  <td className="py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-500'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-gray-400">{formatDateTime(u.createdAt)}</td>
                  <td className="py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {u.isActive ? 'Hoạt động' : 'Bị khóa'}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => toggleActive(u)}
                        className={`text-xs font-semibold px-2 py-1 rounded-lg border ${u.isActive ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-green-200 text-green-600 hover:bg-green-50'}`}
                      >
                        {u.isActive ? 'Khóa' : 'Mở khóa'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {Array.from({ length: pagination.totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}
              className={clsx(
                'h-9 w-9 rounded-xl text-sm font-semibold transition',
                pagination.page === i + 1 ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:border-primary-300'
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
