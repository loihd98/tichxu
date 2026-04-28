/**
 * Format Vietnamese Dong (VND)
 */
export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

/**
 * Format number with commas
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('vi-VN').format(num);
}

/**
 * Format date to Vietnamese locale
 */
export function formatDate(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Countdown string from expiry date
 */
export function getCountdown(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Đã hết hạn';
  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Payment status display
 */
export const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Chờ thanh toán', color: 'yellow' },
  PROCESSING: { label: 'Đang xử lý', color: 'blue' },
  COMPLETED: { label: 'Thành công', color: 'green' },
  FAILED: { label: 'Thất bại', color: 'red' },
  CANCELLED: { label: 'Đã hủy', color: 'gray' },
};

export const XU_TYPE_MAP: Record<string, { label: string; icon: string; color: string }> = {
  TIKTOK: { label: 'TikTok', icon: '🎵', color: 'from-pink-500 to-red-500' },
  SHOPEE: { label: 'Shopee', icon: '🛒', color: 'from-orange-500 to-red-500' },
  GENERAL: { label: 'Chung', icon: '⭐', color: 'from-yellow-400 to-orange-500' },
};
