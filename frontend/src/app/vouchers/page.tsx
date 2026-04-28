'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import api from '@/utils/api';
import { formatVnd, formatDate } from '@/utils/format';
import type { Voucher, Campaign } from '@/types';

export default function VouchersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [activeCampaign, setActiveCampaign] = useState<string>(
    searchParams.get('campaign') || ''
  );

  useEffect(() => {
    async function load() {
      try {
        const [vRes, cRes] = await Promise.all([
          api.get('/vouchers'),
          api.get('/vouchers/campaigns'),
        ]);
        setVouchers(vRes.data || []);
        setCampaigns(cRes.data?.campaigns || cRes.data || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleCampaignChange = useCallback((slug: string) => {
    setActiveCampaign(slug);
    const params = new URLSearchParams();
    if (slug) params.set('campaign', slug);
    const q = params.toString();
    router.replace(q ? `/vouchers?${q}` : '/vouchers', { scroll: false });
  }, [router]);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const selectedCampaign = campaigns.find((c) => c.slug === activeCampaign);

  // Filter vouchers by campaign
  const filteredVouchers = activeCampaign
    ? vouchers.filter((v) => v.campaign?.slug === activeCampaign)
    : vouchers;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-black text-gray-900 mb-2">🎟️ Mã ưu đãi</h1>
        <p className="text-gray-500 mb-6">Sử dụng mã khi mua xu để được giảm giá.</p>

        {/* Campaign filter tabs */}
        {campaigns.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => handleCampaignChange('')}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                !activeCampaign
                  ? 'bg-primary-600 text-white border-primary-600 shadow'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
              }`}
            >
              🌟 Tất cả
            </button>
            {campaigns.map((c) => (
              <button
                key={c.id}
                onClick={() => handleCampaignChange(c.slug)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                  activeCampaign === c.slug
                    ? 'bg-primary-600 text-white border-primary-600 shadow'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
                }`}
              >
                🎉 {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Selected campaign detail */}
        {selectedCampaign ? (
          <section className="mb-8">
            <div className="rounded-2xl overflow-hidden border border-primary-100 shadow-sm">
              <div className="bg-gradient-to-r from-primary-600 to-primary-500 px-5 py-4 text-white">
                <div className="text-xs font-semibold text-primary-200 uppercase tracking-wide mb-1">Chiến dịch</div>
                <h2 className="font-bold text-xl">{selectedCampaign.name}</h2>
                {selectedCampaign.description && (
                  <p className="text-sm text-primary-200 mt-1">{selectedCampaign.description}</p>
                )}
                <p className="text-xs text-primary-300 mt-2">
                  {formatDate(selectedCampaign.startDate)} – {formatDate(selectedCampaign.endDate)}
                </p>
              </div>
              {selectedCampaign.vouchers && selectedCampaign.vouchers.length > 0 && (
                <div className="bg-white p-4 flex flex-wrap gap-2">
                  {selectedCampaign.vouchers.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => copyCode(v.code)}
                      className="flex items-center gap-2 rounded-xl border-2 border-dashed border-primary-300 bg-primary-50 px-3 py-1.5 text-sm font-bold text-primary-700 hover:bg-primary-100 transition"
                    >
                      <span className="font-mono">{v.code}</span>
                      <span className="text-xs">{copied === v.code ? '✅' : '📋'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : campaigns.length > 0 ? (
          /* Show all campaigns when no campaign selected */
          <section className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">🎉 Chiến dịch đang diễn ra</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  onClick={() => handleCampaignChange(c.slug)}
                  className="cursor-pointer rounded-2xl overflow-hidden border border-primary-100 hover:shadow-md transition"
                >
                  <div className="bg-gradient-to-r from-primary-600 to-primary-500 px-5 py-4 text-white">
                    <h3 className="font-bold text-base">{c.name}</h3>
                    {c.description && <p className="text-sm text-primary-200 mt-1 line-clamp-2">{c.description}</p>}
                    <p className="text-xs text-primary-300 mt-2">
                      {formatDate(c.startDate)} – {formatDate(c.endDate)}
                    </p>
                  </div>
                  {c.vouchers && c.vouchers.length > 0 && (
                    <div className="bg-white p-3 flex flex-wrap gap-1.5">
                      {c.vouchers.slice(0, 3).map((v) => (
                        <span
                          key={v.id}
                          className="rounded-xl border border-dashed border-primary-300 bg-primary-50 px-2.5 py-1 text-xs font-bold font-mono text-primary-700"
                        >
                          {v.code}
                        </span>
                      ))}
                      {c.vouchers.length > 3 && (
                        <span className="text-xs text-gray-400 self-center">+{c.vouchers.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Voucher list */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              {activeCampaign ? `Voucher trong chiến dịch` : 'Tất cả voucher'}
            </h2>
            {activeCampaign && (
              <button
                onClick={() => handleCampaignChange('')}
                className="text-xs text-gray-400 hover:text-gray-600"
              >
                Xem tất cả
              </button>
            )}
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : filteredVouchers.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">🎟️</div>
              <p>
                {activeCampaign
                  ? 'Không có voucher nào trong chiến dịch này.'
                  : 'Chưa có voucher nào.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredVouchers.map((v) => (
                <div key={v.id} className="card flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <span className="font-mono text-lg font-black text-primary-600">{v.code}</span>
                      {v.campaign && (
                        <button
                          onClick={() => handleCampaignChange(v.campaign!.slug)}
                          className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-600 hover:bg-primary-100 transition"
                        >
                          🎉 {v.campaign.name}
                        </button>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-gray-900">{v.name}</p>
                    {v.description && <p className="text-xs text-gray-500 mt-0.5">{v.description}</p>}
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                      {v.minOrderVnd > 0 && <span>Từ {formatVnd(v.minOrderVnd)}</span>}
                      {v.expiresAt && <span>HH: {formatDate(v.expiresAt)}</span>}
                      {v.totalUsage && <span>{v.totalUsage - v.usageCount} lượt còn lại</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span className="rounded-xl bg-green-50 px-3 py-1 text-sm font-black text-green-700">
                      {v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                    </span>
                    <button
                      onClick={() => copyCode(v.code)}
                      className="text-xs text-primary-600 font-semibold hover:underline"
                    >
                      {copied === v.code ? 'Đã sao chép ✅' : 'Sao chép 📋'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
