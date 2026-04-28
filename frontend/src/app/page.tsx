import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import type { XuPackage, Campaign, Voucher } from '@/types';
import { formatVnd, formatNumber, XU_TYPE_MAP } from '@/utils/format';

async function getData() {
  // API_URL is for SSR (docker internal), NEXT_PUBLIC_API_URL is for client-side
  const API = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://backend:4000/api';
  try {
    const [pkgRes, campaignRes, voucherRes] = await Promise.all([
      fetch(`${API}/xu/packages`, { next: { revalidate: 60 } }),
      fetch(`${API}/vouchers/campaigns`, { next: { revalidate: 60 } }),
      fetch(`${API}/vouchers`, { next: { revalidate: 60 } }),
    ]);
    const { packages } = await pkgRes.json();
    const campaigns: Campaign[] = await campaignRes.json();
    const vouchers: Voucher[] = await voucherRes.json();
    return { packages: packages || [], campaigns: campaigns || [], vouchers: vouchers || [] };
  } catch {
    return { packages: [], campaigns: [], vouchers: [] };
  }
}

export default async function HomePage() {
  const { packages, campaigns, vouchers } = await getData();

  const tiktokPkgs = packages.filter((p: XuPackage) => p.xuType === 'TIKTOK').slice(0, 4);
  const shopeePkgs = packages.filter((p: XuPackage) => p.xuType === 'SHOPEE').slice(0, 4);
  const publicVouchers = vouchers.filter((v: Voucher) => v.isPublic !== false).slice(0, 6);

  return (
    <>
      <Navbar />
      <main>
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 h-40 w-40 rounded-full bg-white blur-3xl" />
            <div className="absolute bottom-10 right-10 h-60 w-60 rounded-full bg-yellow-400 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium mb-6 backdrop-blur-sm">
              ⚡ Xử lý nhanh • 🔒 Bảo mật • ✅ Uy tín
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-4">
              Mua Xu{' '}
              <span className="text-yellow-400">TikTok</span>{' '}
              &{' '}
              <span className="text-orange-400">Shopee</span>
            </h1>
            <p className="mx-auto max-w-xl text-lg text-primary-200 mb-8">
              Dịch vụ nạp xu nhanh chóng, bảo mật. Thanh toán qua chuyển khoản ngân hàng VietQR.
              Tự động xác nhận trong vài phút.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/xu" className="btn-gold text-base px-8 py-3 shadow-xl">
                Mua xu ngay
              </Link>
              <Link
                href="/vouchers"
                className="btn-secondary text-base px-8 py-3 bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                🎟️ Xem mã ưu đãi
              </Link>
            </div>
            {/* Trust stats */}
            <div className="mt-12 grid grid-cols-3 gap-4 max-w-lg mx-auto">
              {[
                { value: '10K+', label: 'Khách hàng' },
                { value: '99.9%', label: 'Thành công' },
                { value: '< 5 phút', label: 'Xử lý' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                  <div className="text-xl font-black text-yellow-400">{stat.value}</div>
                  <div className="text-xs text-primary-300">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Active Campaigns ──────────────────────────────────── */}
        {campaigns.length > 0 && (
          <section className="bg-gradient-to-r from-indigo-50 to-purple-50 py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex items-center gap-3 mb-5">
                <span className="text-2xl">🎉</span>
                <h2 className="text-xl font-black text-gray-900">Chiến dịch đang diễn ra</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((c: Campaign) => (
                  <Link
                    key={c.id}
                    href={`/xu?campaign=${c.slug}`}
                    className="group rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 p-5 text-white shadow-md hover:shadow-xl hover:scale-[1.01] transition-all"
                  >
                    <div className="text-xs font-semibold text-primary-200 uppercase tracking-wide mb-1">Chiến dịch</div>
                    <h3 className="font-bold text-lg mb-1 group-hover:underline">{c.name}</h3>
                    {c.description && <p className="text-sm text-primary-200 line-clamp-2">{c.description}</p>}
                    {c.vouchers && c.vouchers.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {c.vouchers.slice(0, 3).map((v) => (
                          <span key={v.id} className="rounded-lg bg-white/20 px-2.5 py-1 text-xs font-bold font-mono">
                            {v.code}
                          </span>
                        ))}
                        {c.vouchers.length > 3 && (
                          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-primary-300">+{c.vouchers.length - 3}</span>
                        )}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── TikTok Xu ────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-6 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🎵</span>
              <h2 className="text-2xl font-black text-gray-900">TikTok Xu</h2>
            </div>
            <Link href="/xu?type=TIKTOK" className="text-sm font-semibold text-primary-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          {tiktokPkgs.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {tiktokPkgs.map((pkg: XuPackage) => (
                <HomePkgCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-gray-50 py-10 text-center text-gray-400">
              <p>Chưa có gói TikTok xu nào. Vui lòng quay lại sau.</p>
            </div>
          )}
        </section>

        {/* ── Shopee Xu ────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🛒</span>
              <h2 className="text-2xl font-black text-gray-900">Shopee Xu</h2>
            </div>
            <Link href="/xu?type=SHOPEE" className="text-sm font-semibold text-primary-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          {shopeePkgs.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {shopeePkgs.map((pkg: XuPackage) => (
                <HomePkgCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-gray-50 py-10 text-center text-gray-400">
              <p>Chưa có gói Shopee xu nào. Vui lòng quay lại sau.</p>
            </div>
          )}
        </section>

        {/* ── Why Us ───────────────────────────────────────────── */}
        <section className="bg-gray-50 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-black text-gray-900 mb-10">Tại sao chọn chúng tôi?</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: '⚡', title: 'Xử lý nhanh', desc: 'Xu được cộng vào tài khoản trong vòng vài phút sau khi thanh toán.' },
                { icon: '🔒', title: 'Bảo mật', desc: 'Thông tin thanh toán được mã hóa. Không lưu trữ dữ liệu nhạy cảm.' },
                { icon: '💯', title: 'Uy tín', desc: 'Hơn 10.000 khách hàng tin tưởng. Tỷ lệ thành công 99.9%.' },
                { icon: '💬', title: 'Hỗ trợ 7-23h', desc: 'Đội ngũ hỗ trợ qua Zalo, phản hồi nhanh trong vòng 5 phút.' },
              ].map((item) => (
                <div key={item.title} className="card text-center">
                  <div className="text-4xl mb-3">{item.icon}</div>
                  <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Vouchers ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🎟️</span>
              <h2 className="text-2xl font-black text-gray-900">Mã ưu đãi</h2>
            </div>
            <Link href="/vouchers" className="text-sm font-semibold text-primary-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          {publicVouchers.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {publicVouchers.map((v: Voucher) => (
                <div key={v.id} className="card border-l-4 border-primary-500 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-base font-black text-primary-600">{v.code}</div>
                    <div className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{v.name}</div>
                    {v.campaign && (
                      <div className="text-xs text-primary-500 mt-0.5">🎉 {v.campaign.name}</div>
                    )}
                  </div>
                  <span className="flex-shrink-0 rounded-xl bg-green-50 px-3 py-1.5 text-sm font-black text-green-700">
                    {v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-gray-50 py-10 text-center text-gray-400">
              <div className="text-3xl mb-2">🎟️</div>
              <p>Hiện chưa có mã ưu đãi nào. Hãy theo dõi để cập nhật.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

function HomePkgCard({ pkg }: { pkg: XuPackage }) {
  const typeInfo = XU_TYPE_MAP[pkg.xuType];
  return (
    <div className="card hover:shadow-lg transition-shadow group relative">
      {pkg.isPopular && (
        <div className="absolute -top-2 -right-2 rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-black text-yellow-900 shadow">
          🔥 HOT
        </div>
      )}
      <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-white bg-gradient-to-r ${typeInfo.color} mb-3`}>
        {typeInfo.icon} {typeInfo.label}
      </div>
      <div className="text-2xl font-black text-gray-900 mb-0.5">{formatNumber(pkg.xuAmount)} xu</div>
      {pkg.bonusXu > 0 && (
        <div className="text-xs text-green-600 font-bold mb-2">+{formatNumber(pkg.bonusXu)} thưởng</div>
      )}
      <div className="text-xl font-bold text-primary-600 mb-4">{formatVnd(pkg.priceVnd)}</div>
      <Link
        href={`/xu/${pkg.id}`}
        className={`block w-full text-center rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition bg-gradient-to-r ${typeInfo.color} hover:opacity-90 active:scale-95`}
      >
        Mua ngay
      </Link>
    </div>
  );
}
