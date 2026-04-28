'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/utils/api';
import { formatVnd, formatNumber, formatDateTime, STATUS_MAP, XU_TYPE_MAP } from '@/utils/format';
import type { DashboardStats, PaymentOrder } from '@/types';

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<PaymentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        setStats(res.data.stats);
        setRecentOrders(res.data.recentOrders || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 rounded-full border-4 border-primary-600 border-t-transparent animate-spin" />
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-black text-gray-900 mb-6">Dashboard</h1>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Doanh thu hôm nay', value: formatVnd(stats.todayRevenue), icon: '💰', color: 'from-green-500 to-emerald-600' },
            { label: 'Tổng doanh thu', value: formatVnd(stats.totalRevenue), icon: '📈', color: 'from-primary-600 to-primary-800' },
            { label: 'Đơn chờ xử lý', value: stats.pendingOrders.toString(), icon: '⏳', color: 'from-yellow-500 to-orange-500', urgent: stats.pendingOrders > 0 },
            { label: 'Đơn hôm nay', value: stats.todayOrders.toString(), icon: '📦', color: 'from-blue-500 to-blue-700' },
            { label: 'Tổng đơn', value: formatNumber(stats.totalOrders), icon: '🗂️', color: 'from-gray-600 to-gray-800' },
            { label: 'Người dùng', value: formatNumber(stats.totalUsers), icon: '👥', color: 'from-purple-500 to-purple-700' },
          ].map((s) => (
            <div key={s.label} className={`rounded-2xl bg-gradient-to-br ${s.color} text-white p-5`}>
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className={`text-2xl font-black mb-0.5 ${s.urgent ? 'animate-pulse' : ''}`}>{s.value}</div>
              <div className="text-xs opacity-80">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { href: '/admin/orders?status=PENDING', label: 'Xác nhận đơn chờ', color: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
          { href: '/admin/xu-packages', label: 'Quản lý gói xu', color: 'bg-blue-50 border-blue-200 text-blue-700' },
          { href: '/admin/vouchers', label: 'Thêm voucher', color: 'bg-green-50 border-green-200 text-green-700' },
          { href: '/admin/campaigns', label: 'Tạo chiến dịch', color: 'bg-purple-50 border-purple-200 text-purple-700' },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center justify-center text-center rounded-xl border p-3 text-sm font-semibold hover:shadow-sm transition ${link.color}`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* Recent orders */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900">Đơn hàng gần đây</h2>
          <Link href="/admin/orders" className="text-sm text-primary-600 font-semibold hover:underline">Xem tất cả</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="pb-2 text-left font-semibold text-gray-500">Mã đơn</th>
                <th className="pb-2 text-left font-semibold text-gray-500">Khách hàng</th>
                <th className="pb-2 text-left font-semibold text-gray-500">Gói xu</th>
                <th className="pb-2 text-right font-semibold text-gray-500">Số tiền</th>
                <th className="pb-2 text-center font-semibold text-gray-500">Trạng thái</th>
                <th className="pb-2 text-right font-semibold text-gray-500">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => {
                const status = STATUS_MAP[order.status];
                const typeInfo = XU_TYPE_MAP[order.xuType];
                return (
                  <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5 font-mono text-xs text-gray-600">{order.orderCode}</td>
                    <td className="py-2.5">
                      <div className="font-medium text-gray-900">{(order as any).user?.name}</div>
                      <div className="text-xs text-gray-400">{(order as any).user?.email}</div>
                    </td>
                    <td className="py-2.5">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white bg-gradient-to-r ${typeInfo.color}`}>
                        {typeInfo.icon} {(order as any).xuPackage?.name}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold text-gray-900">{formatVnd(order.finalVnd)}</td>
                    <td className="py-2.5 text-center">
                      <span className={`badge-${status.color}`}>{status.label}</span>
                    </td>
                    <td className="py-2.5 text-right text-xs text-gray-400">{formatDateTime(order.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
