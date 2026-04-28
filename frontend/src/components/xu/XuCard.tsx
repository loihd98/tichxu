'use client';

import { useRouter } from 'next/navigation';
import type { XuPackage } from '@/types';
import { formatVnd, formatNumber, XU_TYPE_MAP } from '@/utils/format';
import clsx from 'clsx';

interface XuCardProps {
  pkg: XuPackage;
}

export default function XuCard({ pkg }: XuCardProps) {
  const router = useRouter();
  const typeInfo = XU_TYPE_MAP[pkg.xuType] || XU_TYPE_MAP.GENERAL;

  return (
    <div
      className={clsx(
        'relative flex flex-col rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 transition hover:shadow-md hover:-translate-y-1 overflow-hidden',
        pkg.isPopular && 'ring-2 ring-primary-500'
      )}
    >
      {/* Popular badge */}
      {pkg.isPopular && (
        <div className="absolute top-0 right-0 z-10">
          <div className="rounded-bl-xl bg-primary-600 px-3 py-1 text-xs font-bold text-white">
            🔥 Phổ biến
          </div>
        </div>
      )}

      {/* Header gradient */}
      <div className={clsx('h-2 w-full bg-gradient-to-r', typeInfo.color)} />

      <div className="flex flex-col flex-1 p-5">
        {/* Type badge */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">{typeInfo.icon}</span>
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {typeInfo.label}
          </span>
        </div>

        {/* Xu amount */}
        <div className="mb-1">
          <span className="text-3xl font-black text-gray-900">{formatNumber(pkg.xuAmount)}</span>
          <span className="ml-1 text-lg font-bold text-gray-400">xu</span>
        </div>

        {/* Bonus */}
        {pkg.bonusXu > 0 && (
          <div className="mb-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              🎁 +{formatNumber(pkg.bonusXu)} xu thưởng
            </span>
          </div>
        )}

        {pkg.description && (
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">{pkg.description}</p>
        )}

        <div className="mt-auto">
          {/* Price */}
          <div className="mb-3 flex items-baseline gap-1">
            <span className="text-2xl font-black text-primary-600">{formatVnd(pkg.priceVnd)}</span>
          </div>

          {/* Price per xu */}
          <p className="text-xs text-gray-400 mb-4">
            ≈ {(pkg.priceVnd / (pkg.xuAmount + pkg.bonusXu)).toFixed(0)}đ/xu
          </p>

          <button
            onClick={() => router.push(`/xu/${pkg.id}`)}
            className={clsx(
              'w-full rounded-xl py-2.5 text-sm font-bold text-white transition active:scale-95',
              `bg-gradient-to-r ${typeInfo.color} hover:opacity-90 shadow-sm`
            )}
          >
            Mua ngay
          </button>
        </div>
      </div>
    </div>
  );
}
