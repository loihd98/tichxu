'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/utils/api';
import { useSearchParams } from 'next/navigation';
import { formatVnd, formatDateTime, formatNumber, STATUS_MAP, XU_TYPE_MAP } from '@/utils/format';
import type { PaymentOrder } from '@/types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const STATUS_OPTIONS = ['', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];

export default function AdminOrdersPage() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page.toString(), limit: '15' });
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      const res = await api.get(`/admin/orders?${params}`);
      setOrders(res.data.orders || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, status, search]);

  useEffect(() => { load(); }, [load]);

  const confirmOrder = async (id: string, adminNote?: string) => {
    setActionId(id);
    try {
      await api.post(`/admin/orders/${id}/confirm`, { adminNote });
      toast.success('Đã xác nhận đơn hàng và cộng xu.');
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Xác nhận thất bại.');
    } finally {
      setActionId(null);
    }
  };

  const cancelOrder = async (id: string) => {
    if (!confirm('Hủy đơn hàng này?')) return;
    setActionId(id);
    try {
      await api.post(`/admin/orders/${id}/cancel`, { adminNote: 'Admin hủy đơn' });
      toast.success('Đã hủy đơn hàng.');
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Hủy thất bại.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-black text-gray-900 mb-6">Quản lý đơn hàng</h1>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          className="input sm:w-64"
          placeholder="Tìm mã đơn, email..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
        />
        <select
          className="input sm:w-48"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s ? STATUS_MAP[s]?.label : 'Tất cả trạng thái'}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="pb-3 text-left font-semibold text-gray-500">Mã đơn</th>
              <th className="pb-3 text-left font-semibold text-gray-500">Khách</th>
              <th className="pb-3 text-left font-semibold text-gray-500">Gói xu</th>
              <th className="pb-3 text-right font-semibold text-gray-500">Tiền</th>
              <th className="pb-3 text-center font-semibold text-gray-500">TT</th>
              <th className="pb-3 text-left font-semibold text-gray-500">Thời gian</th>
              <th className="pb-3 text-center font-semibold text-gray-500">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-400">Đang tải...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-400">Không có đơn hàng.</td></tr>
            ) : orders.map((order) => {
              const status = STATUS_MAP[order.status];
              const typeInfo = XU_TYPE_MAP[order.xuType];
              const isPending = order.status === 'PENDING' || order.status === 'PROCESSING';
              return (
                <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 font-mono text-xs text-gray-700">{order.orderCode}</td>
                  <td className="py-3">
                    <div className="font-medium">{(order as any).user?.name}</div>
                    <div className="text-xs text-gray-400">{(order as any).user?.email}</div>
                  </td>
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white bg-gradient-to-r ${typeInfo.color}`}>
                      {typeInfo.icon} {formatNumber(order.xuAmount)} xu
                    </span>
                    <div className="text-xs text-gray-400">{(order as any).xuPackage?.name}</div>
                  </td>
                  <td className="py-3 text-right font-bold">{formatVnd(order.finalVnd)}</td>
                  <td className="py-3 text-center">
                    <span className={`badge-${status.color}`}>{status.label}</span>
                  </td>
                  <td className="py-3 text-xs text-gray-400">{formatDateTime(order.createdAt)}</td>
                  <td className="py-3 text-center">
                    {isPending && (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => confirmOrder(order.id)}
                          disabled={actionId === order.id}
                          className="rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          ✅ Xác nhận
                        </button>
                        <button
                          onClick={() => cancelOrder(order.id)}
                          disabled={actionId === order.id}
                          className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-200 disabled:opacity-50"
                        >
                          ✖ Hủy
                        </button>
                      </div>
                    )}
                    {order.status === 'COMPLETED' && order.adminNote && (
                      <div className="text-xs text-gray-400">{order.adminNote}</div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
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
