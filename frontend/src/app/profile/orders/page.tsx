'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/api';
import { formatVnd, formatDateTime, formatNumber, STATUS_MAP, XU_TYPE_MAP } from '@/utils/format';
import type { PaymentOrder } from '@/types';
import clsx from 'clsx';

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    async function load() {
      try {
        const res = await api.get(`/xu/orders?page=${pagination.page}&limit=10`);
        setOrders(res.data.orders || []);
        setPagination(res.data.pagination);
      } finally {
        setFetching(false);
      }
    }
    load();
  }, [user, pagination.page]);

  if (loading || !user) return null;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-black text-gray-900 mb-6">Lịch sử mua xu</h1>

        {fetching ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-gray-100 animate-pulse" />)}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📋</div>
            <p>Bạn chưa có giao dịch nào.</p>
            <a href="/xu" className="mt-4 inline-block btn-primary">Mua xu ngay</a>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {orders.map((order) => {
                const status = STATUS_MAP[order.status];
                const typeInfo = XU_TYPE_MAP[order.xuType];
                return (
                  <div key={order.id} className="card">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white bg-gradient-to-r ${typeInfo.color}`}>
                            {typeInfo.icon} {typeInfo.label}
                          </span>
                          <span className={`badge-${status.color}`}>{status.label}</span>
                        </div>
                        <div className="font-mono text-sm text-gray-500">{order.orderCode}</div>
                        <div className="font-bold text-gray-900 mt-1">
                          {formatNumber(order.xuAmount + order.bonusXu)} xu
                          {order.bonusXu > 0 && (
                            <span className="ml-1.5 text-xs text-green-600">(+{formatNumber(order.bonusXu)} thưởng)</span>
                          )}
                        </div>
                        {order.voucher && (
                          <div className="text-xs text-gray-400 mt-0.5">Voucher: {order.voucher.code}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-black text-primary-600">{formatVnd(order.finalVnd)}</div>
                        {order.discountVnd > 0 && (
                          <div className="text-xs text-green-600">Giảm {formatVnd(order.discountVnd)}</div>
                        )}
                        <div className="text-xs text-gray-400 mt-1">{formatDateTime(order.createdAt)}</div>
                        {order.confirmedAt && (
                          <div className="text-xs text-green-500">✅ {formatDateTime(order.confirmedAt)}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                {Array.from({ length: pagination.totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}
                    className={clsx(
                      'h-9 w-9 rounded-xl text-sm font-semibold transition',
                      pagination.page === i + 1
                        ? 'bg-primary-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-700 hover:border-primary-300'
                    )}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
