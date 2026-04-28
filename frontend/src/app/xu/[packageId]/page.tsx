'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import QRPaymentModal from '@/components/xu/QRPaymentModal';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/api';
import { formatVnd, formatNumber, XU_TYPE_MAP } from '@/utils/format';
import type { XuPackage, CreateOrderResponse, Campaign } from '@/types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function BuyXuPage() {
  const { packageId } = useParams() as { packageId: string };
  const { user } = useAuth();
  const router = useRouter();

  const [pkg, setPkg] = useState<XuPackage | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherResult, setVoucherResult] = useState<{
    valid: boolean; discountVnd: number; finalVnd: number; voucher?: { code: string; name: string };
  } | null>(null);
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [orderData, setOrderData] = useState<CreateOrderResponse | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [pkgRes, campaignRes] = await Promise.all([
          api.get('/xu/packages'),
          api.get('/vouchers/campaigns'),
        ]);
        const all: XuPackage[] = pkgRes.data.packages || [];
        const found = all.find((p) => p.id === packageId);
        if (!found) {
          toast.error('Gói xu không tồn tại.');
          router.push('/xu');
          return;
        }
        setPkg(found);
        setCampaigns(campaignRes.data?.campaigns || campaignRes.data || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [packageId, router]);

  const checkVoucher = async () => {
    if (!voucherCode.trim() || !pkg) return;
    setCheckingVoucher(true);
    try {
      const res = await api.post('/xu/voucher/validate', { code: voucherCode.trim(), packageId: pkg.id });
      setVoucherResult(res.data);
      toast.success(`✅ Voucher hợp lệ! Giảm ${formatVnd(res.data.discountVnd)}`);
    } catch (err: any) {
      setVoucherResult(null);
      toast.error(err?.response?.data?.error || 'Voucher không hợp lệ.');
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleBuy = async () => {
    if (!user) {
      toast.error('Vui lòng đăng nhập để mua xu.');
      router.push('/auth/login');
      return;
    }
    if (!pkg) return;

    setCreatingOrder(true);
    try {
      const res = await api.post('/xu/orders', {
        packageId: pkg.id,
        voucherCode: voucherResult?.valid ? voucherCode.trim() : undefined,
      });
      setOrderData(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Không thể tạo đơn hàng. Vui lòng thử lại.');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleSuccess = useCallback(() => {
    setOrderData(null);
    router.push('/profile/orders');
  }, [router]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-primary-600 border-t-transparent animate-spin" />
        </div>
      </>
    );
  }

  if (!pkg) return null;

  const typeInfo = XU_TYPE_MAP[pkg.xuType];
  const finalPrice = voucherResult?.finalVnd ?? pkg.priceVnd;
  const discountVnd = voucherResult?.discountVnd ?? 0;

  // Campaigns whose vouchers apply to this package type
  const relevantCampaigns = campaigns.filter((c) =>
    c.vouchers?.some((v: any) => !v.xuType || v.xuType === pkg.xuType || v.xuType === 'GENERAL')
  );

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/" className="hover:text-primary-600">Trang chủ</Link>
          <span>/</span>
          <Link href="/xu" className="hover:text-primary-600">Mua Xu</Link>
          <span>/</span>
          <span className="text-gray-900 font-medium">{pkg.name}</span>
        </nav>

        {/* Package summary */}
        <div className="card mb-6">
          <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white bg-gradient-to-r ${typeInfo.color} mb-4`}>
            {typeInfo.icon} {typeInfo.label}
          </div>
          <h1 className="text-2xl font-black text-gray-900 mb-1">{pkg.name}</h1>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-4xl font-black text-gray-900">{formatNumber(pkg.xuAmount)}</span>
            <span className="text-xl text-gray-400 font-bold">xu</span>
            {pkg.bonusXu > 0 && (
              <span className="rounded-full bg-green-50 px-3 py-1 text-sm font-bold text-green-700">
                +{formatNumber(pkg.bonusXu)} thưởng
              </span>
            )}
          </div>

          {/* Price breakdown */}
          <div className="rounded-xl bg-gray-50 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Giá gốc</span>
              <span className="font-semibold text-gray-900">{formatVnd(pkg.priceVnd)}</span>
            </div>
            {discountVnd > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Giảm giá ({voucherResult?.voucher?.code})</span>
                <span className="font-semibold">-{formatVnd(discountVnd)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-200 pt-2">
              <span className="font-bold text-gray-900">Tổng thanh toán</span>
              <span className="text-xl font-black text-primary-600">{formatVnd(finalPrice)}</span>
            </div>
          </div>
        </div>

        {/* Voucher input */}
        <div className="card mb-6">
          <h2 className="font-bold text-gray-900 mb-3">🎟️ Mã giảm giá</h2>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Nhập mã voucher"
              value={voucherCode}
              onChange={(e) => {
                setVoucherCode(e.target.value.toUpperCase());
                setVoucherResult(null);
              }}
            />
            <button
              onClick={checkVoucher}
              disabled={checkingVoucher || !voucherCode.trim()}
              className="btn-secondary min-w-[100px]"
            >
              {checkingVoucher ? '...' : 'Áp dụng'}
            </button>
          </div>
          {voucherResult?.valid && (
            <p className="mt-2 text-sm text-green-600 font-semibold">
              ✅ {voucherResult.voucher?.name} — Tiết kiệm {formatVnd(voucherResult.discountVnd)}
            </p>
          )}
        </div>

        {/* Relevant campaigns */}
        {relevantCampaigns.length > 0 && (
          <div className="card mb-6">
            <h2 className="font-bold text-gray-900 mb-3">🎉 Chiến dịch ưu đãi áp dụng</h2>
            <div className="space-y-3">
              {relevantCampaigns.map((c) => (
                <div key={c.id} className="rounded-xl border border-primary-100 bg-primary-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-gradient-to-r from-primary-600 to-primary-500 text-white flex items-center justify-between">
                    <span className="font-bold text-sm">{c.name}</span>
                    {c.description && (
                      <span className="text-xs text-primary-200 truncate ml-2 max-w-[160px]">{c.description}</span>
                    )}
                  </div>
                  {c.vouchers && c.vouchers.length > 0 && (
                    <div className="px-4 py-2.5 flex flex-wrap gap-2">
                      {c.vouchers.map((v: any) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            setVoucherCode(v.code);
                            setVoucherResult(null);
                          }}
                          className="flex items-center gap-1.5 rounded-lg border-2 border-dashed border-primary-300 bg-white px-3 py-1 text-sm font-bold font-mono text-primary-700 hover:bg-primary-50 transition"
                          title="Nhấn để áp dụng mã này"
                        >
                          {v.code}
                          <span className="text-xs text-gray-400 font-normal">click để dùng</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Buy button */}
        <button
          onClick={handleBuy}
          disabled={creatingOrder}
          className={clsx(
            'w-full rounded-2xl py-4 text-lg font-black text-white shadow-xl transition active:scale-95',
            `bg-gradient-to-r ${typeInfo.color}`,
            creatingOrder && 'opacity-70 cursor-not-allowed'
          )}
        >
          {creatingOrder ? 'Đang tạo đơn hàng...' : `Thanh toán ${formatVnd(finalPrice)}`}
        </button>

        {/* Security note */}
        <div className="mt-4 flex items-center justify-center gap-3 text-xs text-gray-400">
          <span>🔒 Bảo mật SSL</span>
          <span>•</span>
          <span>⚡ Xử lý tự động</span>
          <span>•</span>
          <span>💬 Hỗ trợ 7-23h</span>
        </div>
      </main>

      {/* QR Payment Modal */}
      {orderData && (
        <QRPaymentModal
          orderData={orderData}
          onClose={() => setOrderData(null)}
          onSuccess={handleSuccess}
        />
      )}

      <Footer />
    </>
  );
}
