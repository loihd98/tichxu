'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import type { CreateOrderResponse, PaymentOrder } from '@/types';
import { formatVnd, formatDateTime, STATUS_MAP } from '@/utils/format';
import { usePolling } from '@/hooks/usePolling';
import api from '@/utils/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface QRPaymentModalProps {
  orderData: CreateOrderResponse;
  onClose: () => void;
  onSuccess: () => void;
}

export default function QRPaymentModal({ orderData, onClose, onSuccess }: QRPaymentModalProps) {
  const { order, qrUrl, bankInfo, expireMinutes, zaloContact } = orderData;
  const [status, setStatus] = useState<PaymentOrder['status']>(order.status);
  const [countdown, setCountdown] = useState('');
  const [expired, setExpired] = useState(false);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      const diff = new Date(order.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('Hết hạn');
        setExpired(true);
        clearInterval(timer);
        return;
      }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${m}:${String(s).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [order.expiresAt]);

  // Poll order status
  const pollStatus = useCallback(async () => {
    try {
      const res = await api.get(`/xu/orders/${order.id}/status`);
      const newStatus = res.data.status as PaymentOrder['status'];
      setStatus(newStatus);
      if (newStatus === 'COMPLETED') {
        toast.success('🎉 Thanh toán thành công! Xu đã được cộng vào tài khoản.');
        onSuccess();
        return true;
      }
      if (newStatus === 'CANCELLED' || newStatus === 'FAILED') {
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  }, [order.id, onSuccess]);

  usePolling(pollStatus, {
    interval: 5000,
    maxDuration: expireMinutes * 60 * 1000,
    enabled: status === 'PENDING' || status === 'PROCESSING',
  });

  const isDone = status === 'COMPLETED' || status === 'CANCELLED' || status === 'FAILED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg">Thanh toán</h2>
              <p className="text-sm text-primary-200">Mã đơn: {order.orderCode}</p>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/20 transition">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Status */}
          {status !== 'PENDING' && (
            <div className={clsx(
              'rounded-xl p-3 text-center font-semibold text-sm',
              status === 'COMPLETED' ? 'bg-green-50 text-green-700' :
              status === 'CANCELLED' ? 'bg-gray-50 text-gray-600' :
              'bg-red-50 text-red-700'
            )}>
              {STATUS_MAP[status]?.label || status}
            </div>
          )}

          {/* QR Code */}
          {!isDone && (
            <div className="flex flex-col items-center">
              <div className="relative rounded-xl overflow-hidden border-4 border-primary-100 shadow-inner">
                <Image
                  src={qrUrl}
                  alt="QR thanh toán VietQR"
                  width={200}
                  height={200}
                  className="block"
                  unoptimized
                />
              </div>
              {/* Countdown */}
              <div className={clsx(
                'mt-2 flex items-center gap-1.5 text-sm font-semibold',
                expired ? 'text-red-600' : 'text-gray-600'
              )}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {expired ? 'Đã hết hạn' : `Còn lại: ${countdown}`}
              </div>
            </div>
          )}

          {/* Bank info */}
          {!isDone && (
            <div className="rounded-xl bg-gray-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Ngân hàng</span>
                <span className="font-semibold text-gray-900">{bankInfo.bankName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Số tài khoản</span>
                <span className="font-mono font-bold text-gray-900 select-all">{bankInfo.accountNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tên TK</span>
                <span className="font-semibold text-gray-900">{bankInfo.accountName}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-2">
                <span className="text-gray-500">Số tiền</span>
                <span className="font-black text-lg text-primary-600">{formatVnd(order.finalVnd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Nội dung CK</span>
                <span className="font-mono font-bold text-red-600 select-all">{order.orderCode}</span>
              </div>
            </div>
          )}

          {/* Instructions */}
          {!isDone && (
            <div className="rounded-xl bg-yellow-50 border border-yellow-200 p-3">
              <p className="text-xs text-yellow-800 font-medium mb-1">⚠️ Lưu ý quan trọng:</p>
              <ul className="text-xs text-yellow-700 space-y-1 list-disc list-inside">
                <li>Ghi đúng nội dung chuyển khoản: <strong>{order.orderCode}</strong></li>
                <li>Chuyển đúng số tiền: <strong>{formatVnd(order.finalVnd)}</strong></li>
                <li>Hệ thống tự xác nhận trong vài phút</li>
              </ul>
            </div>
          )}

          {/* Polling indicator */}
          {(status === 'PENDING' || status === 'PROCESSING') && !expired && (
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
              <div className="h-2 w-2 rounded-full bg-yellow-400 animate-ping" />
              Đang chờ xác nhận thanh toán...
            </div>
          )}

          {/* Zalo contact */}
          <a
            href={zaloContact.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#0068ff] py-2.5 text-sm font-semibold text-white hover:opacity-90 transition active:scale-95"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 18a8 8 0 110-16 8 8 0 010 16zm-1-5h2v2h-2zm0-8h2v6h-2z"/>
            </svg>
            Liên hệ admin qua Zalo: {zaloContact.phone}
          </a>
        </div>
      </div>
    </div>
  );
}
