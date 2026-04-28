'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { formatNumber } from '@/utils/format';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'XuMarket';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    toast.success('Đã đăng xuất.');
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-sm shadow-sm">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 shadow">
            <span className="text-lg font-black text-white">X</span>
          </div>
          <span className="text-lg font-bold text-gray-900">{SITE_NAME}</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-6 md:flex">
          <Link href="/xu" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition">
            Mua Xu
          </Link>
          <Link href="/vouchers" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition">
            Ưu đãi
          </Link>
          <a
            href={process.env.NEXT_PUBLIC_ZALO_OA_URL || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-gray-600 hover:text-primary-600 transition"
          >
            Hỗ trợ
          </a>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                <div className="h-6 w-6 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:block max-w-[100px] truncate">{user.name}</span>
                {user.xuBalance && (
                  <span className="hidden sm:flex items-center gap-1 rounded-full bg-yellow-50 px-2 py-0.5 text-xs font-semibold text-yellow-700">
                    ⭐ {formatNumber((user.xuBalance.tiktokXu || 0) + (user.xuBalance.shopeeXu || 0) + (user.xuBalance.generalXu || 0))}
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-gray-100 bg-white py-1 shadow-lg"
                  onClick={() => setDropdownOpen(false)}
                >
                  <Link href="/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Tài khoản
                  </Link>
                  <Link href="/profile/orders" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Lịch sử mua
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link href="/admin" className="block px-4 py-2 text-sm text-primary-600 font-semibold hover:bg-gray-50">
                      Quản trị
                    </Link>
                  )}
                  <hr className="my-1 border-gray-100" />
                  <button
                    onClick={handleLogout}
                    className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50"
                  >
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/auth/login" className="text-sm font-medium text-gray-600 hover:text-primary-600">
                Đăng nhập
              </Link>
              <Link href="/auth/register" className="btn-primary text-xs sm:text-sm">
                Đăng ký
              </Link>
            </>
          )}

          {/* Mobile menu button */}
          <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-2">
          <Link href="/xu" className="block text-sm font-medium text-gray-700 py-2" onClick={() => setMenuOpen(false)}>
            Mua Xu
          </Link>
          <Link href="/vouchers" className="block text-sm font-medium text-gray-700 py-2" onClick={() => setMenuOpen(false)}>
            Ưu đãi
          </Link>
          <a href={process.env.NEXT_PUBLIC_ZALO_OA_URL || '#'} target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-gray-700 py-2">
            Hỗ trợ Zalo
          </a>
        </div>
      )}
    </header>
  );
}
