import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/contexts/AuthContext';
import './globals.css';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'XuMarket';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://xumarket.vn';

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: `${SITE_NAME} - Mua Xu TikTok, Shopee Nhanh - Uy Tín`,
    template: `%s | ${SITE_NAME}`,
  },
  description: 'Dịch vụ mua xu TikTok, xu Shopee nhanh chóng, uy tín, bảo mật. Thanh toán qua VietQR, xử lý tức thì.',
  keywords: ['mua xu tiktok', 'mua xu shopee', 'nạp xu tiktok', 'xu tiktok giá rẻ'],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: BASE_URL,
    siteName: SITE_NAME,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <AuthProvider>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 4000,
              style: { borderRadius: '12px', fontSize: '14px' },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
