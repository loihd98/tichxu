'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import XuCard from '@/components/xu/XuCard';
import type { XuPackage, XuType, Campaign } from '@/types';
import api from '@/utils/api';

const TYPES: { key: XuType | 'ALL'; label: string; icon: string }[] = [
  { key: 'ALL', label: 'Tất cả', icon: '🌟' },
  { key: 'TIKTOK', label: 'TikTok', icon: '🎵' },
  { key: 'SHOPEE', label: 'Shopee', icon: '🛒' },
];

export default function XuPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [packages, setPackages] = useState<XuPackage[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeType, setActiveType] = useState<XuType | 'ALL'>(
    (searchParams.get('type') as XuType) || 'ALL'
  );
  const [activeCampaign, setActiveCampaign] = useState<string>(
    searchParams.get('campaign') || ''
  );
  const [loading, setLoading] = useState(true);

  // Sync URL params
  const updateUrl = useCallback((type: XuType | 'ALL', campaign: string) => {
    const params = new URLSearchParams();
    if (type !== 'ALL') params.set('type', type);
    if (campaign) params.set('campaign', campaign);
    const q = params.toString();
    router.replace(q ? `/xu?${q}` : '/xu', { scroll: false });
  }, [router]);

  // Load campaigns once
  useEffect(() => {
    api.get('/vouchers/campaigns').then((res) => {
      setCampaigns(res.data.campaigns || []);
    }).catch(() => {});
  }, []);

  // Load packages when filters change
  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (activeType !== 'ALL') params.type = activeType;
    const query = new URLSearchParams(params).toString();
    api.get(`/xu/packages${query ? `?${query}` : ''}`).then((res) => {
      setPackages(res.data.packages || []);
    }).catch(() => {
      setPackages([]);
    }).finally(() => setLoading(false));
  }, [activeType]);

  const handleTypeChange = (type: XuType | 'ALL') => {
    setActiveType(type);
    updateUrl(type, activeCampaign);
  };

  const handleCampaignChange = (slug: string) => {
    setActiveCampaign(slug);
    updateUrl(activeType, slug);
  };

  // Filter packages by campaign if selected
  const selectedCampaign = campaigns.find((c) => c.slug === activeCampaign);
  const campaignXuTypes: Set<string> = new Set(
    selectedCampaign?.vouchers?.map((v: any) => v.xuType).filter(Boolean) || []
  );
  const filteredPackages = activeCampaign && campaignXuTypes.size > 0
    ? packages.filter((p) => campaignXuTypes.has(p.xuType) || campaignXuTypes.has('GENERAL'))
    : packages;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-gray-900 mb-2">Mua Xu</h1>
          <p className="text-gray-500">Chọn gói xu phù hợp. Thanh toán qua ngân hàng, xác nhận tự động.</p>
        </div>

        {/* Type filter */}
        <div className="flex items-center justify-center flex-wrap gap-3 mb-4">
          {TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => handleTypeChange(t.key)}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                activeType === t.key
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-primary-300'
              }`}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Campaign filter */}
        {campaigns.length > 0 && (
          <div className="flex items-center justify-center flex-wrap gap-2 mb-8">
            <button
              onClick={() => handleCampaignChange('')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition border ${
                !activeCampaign
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-indigo-300'
              }`}
            >
              🎯 Tất cả chiến dịch
            </button>
            {campaigns.map((c) => (
              <button
                key={c.id}
                onClick={() => handleCampaignChange(c.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition border ${
                  activeCampaign === c.slug
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-indigo-300'
                }`}
              >
                🎉 {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Active campaign banner */}
        {selectedCampaign && (
          <div className="mb-6 rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 p-5 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs text-primary-200 uppercase tracking-wide font-semibold mb-0.5">
                  Chiến dịch đang áp dụng
                </div>
                <h3 className="font-bold text-lg">{selectedCampaign.name}</h3>
                {selectedCampaign.description && (
                  <p className="text-sm text-primary-200 mt-0.5">{selectedCampaign.description}</p>
                )}
              </div>
              {selectedCampaign.vouchers && selectedCampaign.vouchers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedCampaign.vouchers.map((v: any) => (
                    <span
                      key={v.id}
                      className="rounded-xl bg-white/20 px-3 py-1.5 text-sm font-black font-mono"
                    >
                      {v.code}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="mb-8 rounded-2xl bg-gradient-to-r from-primary-50 to-blue-50 p-5">
          <h3 className="font-bold text-gray-900 mb-3 text-sm">📋 Hướng dẫn mua xu:</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {[
              { step: '1', desc: 'Chọn gói xu phù hợp' },
              { step: '2', desc: 'Quét QR hoặc chuyển khoản ngân hàng' },
              { step: '3', desc: 'Hệ thống tự xác nhận (hoặc liên hệ Zalo)' },
              { step: '4', desc: 'Xu được cộng vào tài khoản' },
            ].map((item) => (
              <div key={item.step} className="flex items-center gap-2.5">
                <div className="h-7 w-7 flex-shrink-0 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center">
                  {item.step}
                </div>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Packages grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <p>Không có gói xu nào phù hợp.</p>
            {activeCampaign && (
              <button
                onClick={() => handleCampaignChange('')}
                className="mt-4 text-sm text-primary-600 hover:underline"
              >
                Xem tất cả gói xu
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPackages.map((pkg) => (
              <XuCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
