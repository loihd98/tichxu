'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import clsx from 'clsx';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: '📊', exact: true },
  { href: '/admin/orders', label: 'Đơn hàng', icon: '📦' },
  { href: '/admin/xu-packages', label: 'Gói xu', icon: '💰' },
  { href: '/admin/vouchers', label: 'Voucher', icon: '🎟️' },
  { href: '/admin/campaigns', label: 'Chiến dịch', icon: '🎉' },
  { href: '/admin/users', label: 'Người dùng', icon: '👥' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  if (loading || !user) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-gray-900 text-white">
        <div className="px-5 py-5 border-b border-gray-800">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <span className="text-sm font-black">X</span>
            </div>
            <span className="font-bold text-sm">XuMarket Admin</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                )}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pb-4 border-t border-gray-800 pt-4">
          <div className="flex items-center gap-2 px-3 mb-3">
            <div className="h-7 w-7 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold">
              {user.name.charAt(0)}
            </div>
            <div>
              <div className="text-xs font-semibold text-white truncate max-w-[110px]">{user.name}</div>
              <div className="text-xs text-gray-500">Admin</div>
            </div>
          </div>
          <Link href="/" className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-gray-400 hover:text-white hover:bg-gray-800 transition">
            🌐 Xem website
          </Link>
          <button
            onClick={() => logout().then(() => router.push('/auth/login'))}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-gray-400 hover:text-red-400 hover:bg-gray-800 transition"
          >
            🚪 Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <div className="md:hidden bg-gray-900 text-white px-4 py-3 flex items-center justify-between">
          <span className="font-bold">XuMarket Admin</span>
          <div className="flex items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={clsx('p-1.5 rounded-lg text-sm', active ? 'bg-primary-600' : 'text-gray-400')}>
                  {item.icon}
                </Link>
              );
            })}
          </div>
        </div>
        <main className="flex-1 p-4 sm:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
