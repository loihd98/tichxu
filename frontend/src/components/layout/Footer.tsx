import Link from 'next/link';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'XuMarket';

export default function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-800">
                <span className="text-sm font-black text-white">X</span>
              </div>
              <span className="font-bold text-gray-900">{SITE_NAME}</span>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed">
              Dịch vụ mua xu TikTok, Shopee uy tín. Bảo mật thông tin, xử lý nhanh chóng.
            </p>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Dịch vụ</h3>
            <ul className="space-y-2">
              <li><Link href="/xu?type=TIKTOK" className="text-sm text-gray-500 hover:text-primary-600">Xu TikTok</Link></li>
              <li><Link href="/xu?type=SHOPEE" className="text-sm text-gray-500 hover:text-primary-600">Xu Shopee</Link></li>
              <li><Link href="/vouchers" className="text-sm text-gray-500 hover:text-primary-600">Voucher ưu đãi</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Tài khoản</h3>
            <ul className="space-y-2">
              <li><Link href="/auth/login" className="text-sm text-gray-500 hover:text-primary-600">Đăng nhập</Link></li>
              <li><Link href="/auth/register" className="text-sm text-gray-500 hover:text-primary-600">Đăng ký</Link></li>
              <li><Link href="/profile/orders" className="text-sm text-gray-500 hover:text-primary-600">Lịch sử giao dịch</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Hỗ trợ</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href={process.env.NEXT_PUBLIC_ZALO_OA_URL || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-500 hover:text-primary-600 flex items-center gap-1"
                >
                  💬 Zalo: {process.env.NEXT_PUBLIC_ZALO_PHONE}
                </a>
              </li>
            </ul>
            <div className="mt-4 rounded-xl bg-green-50 px-3 py-2">
              <p className="text-xs font-medium text-green-700">✅ Hỗ trợ 7:00 - 23:00 hàng ngày</p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-400">© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-xs text-gray-400">🔒 Bảo mật SSL</span>
            <span className="flex items-center gap-1 text-xs text-gray-400">⚡ Xử lý nhanh</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
