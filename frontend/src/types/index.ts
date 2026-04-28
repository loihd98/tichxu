// ── Enums ──────────────────────────────────────────────────
export type Role = 'USER' | 'ADMIN';
export type XuType = 'TIKTOK' | 'SHOPEE' | 'GENERAL';
export type DiscountType = 'PERCENT' | 'FIXED';
export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

// ── Models ─────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: Role;
  phone?: string;
  zaloPhone?: string;
  createdAt: string;
  xuBalance?: XuBalance;
}

export interface XuBalance {
  tiktokXu: number;
  shopeeXu: number;
  generalXu: number;
}

export interface XuPackage {
  id: string;
  name: string;
  description?: string;
  xuAmount: number;
  bonusXu: number;
  priceVnd: number;
  xuType: XuType;
  imageUrl?: string;
  isActive: boolean;
  isPopular: boolean;
  sortOrder: number;
}

export interface Campaign {
  id: string;
  name: string;
  slug: string;
  description?: string;
  bannerUrl?: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  vouchers?: Voucher[];
}

export interface Voucher {
  id: string;
  code: string;
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderVnd: number;
  maxDiscountVnd?: number;
  totalUsage?: number;
  usageCount: number;
  maxPerUser: number;
  isActive: boolean;
  isPublic: boolean;
  expiresAt?: string;
  campaignId?: string;
  campaign?: Pick<Campaign, 'name' | 'slug'>;
}

export interface PaymentOrder {
  id: string;
  orderCode: string;
  userId: string;
  user?: Pick<User, 'name' | 'email' | 'phone' | 'zaloPhone'>;
  xuPackageId: string;
  xuPackage?: Pick<XuPackage, 'name' | 'xuType'>;
  originalVnd: number;
  discountVnd: number;
  finalVnd: number;
  xuAmount: number;
  bonusXu: number;
  xuType: XuType;
  voucherId?: string;
  voucher?: Pick<Voucher, 'code' | 'name'>;
  status: PaymentStatus;
  bankTxnRef?: string;
  adminNote?: string;
  confirmedAt?: string;
  expiresAt: string;
  createdAt: string;
}

export interface BankInfo {
  bankId: string;
  accountNo: string;
  accountName: string;
  bankName: string;
}

export interface CreateOrderResponse {
  order: PaymentOrder;
  qrUrl: string;
  bankInfo: BankInfo;
  expiresAt: string;
  expireMinutes: number;
  zaloContact: { phone: string; url: string };
}

export interface PaginatedResponse<T> {
  data?: T[];
  orders?: T[];
  users?: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  totalUsers: number;
  totalOrders: number;
  pendingOrders: number;
  todayOrders: number;
  totalRevenue: number;
  todayRevenue: number;
}
