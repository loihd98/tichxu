const prisma = require('../config/db');
const { generateVietQRUrl, getBankInfo, getBankName } = require('../utils/vietqr');
const { generateOrderCode } = require('../utils/orderCode');
const { createError } = require('../middleware/errorHandler');

const ORDER_EXPIRE_MINUTES = parseInt(process.env.ORDER_EXPIRE_MINUTES || '15', 10);

// ── Get all active packages ────────────────────────────────
async function getPackages(req, res, next) {
  try {
    const { type } = req.query; // TIKTOK | SHOPEE | GENERAL
    const where = { isActive: true };
    if (type && ['TIKTOK', 'SHOPEE', 'GENERAL'].includes(type.toUpperCase())) {
      where.xuType = type.toUpperCase();
    }

    const packages = await prisma.xuPackage.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { priceVnd: 'asc' }],
    });

    // Attach bank info for QR display
    const bankInfo = getBankInfo();
    res.json({ packages, bankInfo: { ...bankInfo, bankName: getBankName() } });
  } catch (err) {
    next(err);
  }
}

// ── Get user xu balance ────────────────────────────────────
async function getBalance(req, res, next) {
  try {
    const balance = await prisma.xuBalance.findUnique({
      where: { userId: req.user.sub },
    });
    res.json(balance || { tiktokXu: 0, shopeeXu: 0, generalXu: 0 });
  } catch (err) {
    next(err);
  }
}

// ── Create payment order ───────────────────────────────────
async function createOrder(req, res, next) {
  try {
    const { packageId, voucherCode } = req.body;
    if (!packageId) throw createError('Vui lòng chọn gói xu.', 400);

    const pkg = await prisma.xuPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.isActive) throw createError('Gói xu không tồn tại hoặc đã hết hàng.', 404);

    let originalVnd = pkg.priceVnd;
    let discountVnd = 0;
    let voucherId = null;
    let appliedVoucher = null;

    // Validate voucher if provided
    if (voucherCode) {
      const now = new Date();
      const voucher = await prisma.voucher.findUnique({
        where: { code: voucherCode.toUpperCase().trim() },
      });

      if (!voucher || !voucher.isActive) {
        throw createError('Mã voucher không hợp lệ hoặc đã hết hạn.', 400);
      }
      if (voucher.expiresAt && voucher.expiresAt < now) {
        throw createError('Mã voucher đã hết hạn.', 400);
      }
      if (voucher.totalUsage !== null && voucher.usageCount >= voucher.totalUsage) {
        throw createError('Mã voucher đã được sử dụng hết.', 400);
      }
      if (originalVnd < voucher.minOrderVnd) {
        throw createError(
          `Đơn hàng tối thiểu ${voucher.minOrderVnd.toLocaleString('vi-VN')}đ để dùng voucher này.`,
          400
        );
      }

      // Check per-user usage
      const userUsage = await prisma.paymentOrder.count({
        where: { userId: req.user.sub, voucherId: voucher.id, status: { in: ['COMPLETED', 'PENDING', 'PROCESSING'] } },
      });
      if (userUsage >= voucher.maxPerUser) {
        throw createError('Bạn đã sử dụng voucher này rồi.', 400);
      }

      // Calculate discount
      if (voucher.discountType === 'PERCENT') {
        discountVnd = Math.round((originalVnd * voucher.discountValue) / 100);
        if (voucher.maxDiscountVnd) {
          discountVnd = Math.min(discountVnd, voucher.maxDiscountVnd);
        }
      } else {
        discountVnd = Math.min(voucher.discountValue, originalVnd);
      }

      voucherId = voucher.id;
      appliedVoucher = voucher;
    }

    const finalVnd = Math.max(originalVnd - discountVnd, 0);
    const orderCode = generateOrderCode();
    const expiresAt = new Date(Date.now() + ORDER_EXPIRE_MINUTES * 60 * 1000);

    const order = await prisma.paymentOrder.create({
      data: {
        orderCode,
        userId: req.user.sub,
        xuPackageId: pkg.id,
        originalVnd,
        discountVnd,
        finalVnd,
        xuAmount: pkg.xuAmount,
        bonusXu: pkg.bonusXu,
        xuType: pkg.xuType,
        voucherId,
        expiresAt,
      },
      include: { xuPackage: true },
    });

    // Increment voucher usage
    if (voucherId) {
      await prisma.voucher.update({
        where: { id: voucherId },
        data: { usageCount: { increment: 1 } },
      });
    }

    const qrUrl = generateVietQRUrl(finalVnd, orderCode);
    const bankInfo = getBankInfo();

    res.status(201).json({
      order,
      qrUrl,
      bankInfo: {
        ...bankInfo,
        bankName: getBankName(),
      },
      expiresAt,
      expireMinutes: ORDER_EXPIRE_MINUTES,
      zaloContact: {
        phone: process.env.ZALO_PHONE,
        url: process.env.ZALO_OA_URL,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ── Get my orders ──────────────────────────────────────────
async function getMyOrders(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, parseInt(req.query.limit || '10', 10));
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      prisma.paymentOrder.findMany({
        where: { userId: req.user.sub },
        include: {
          xuPackage: { select: { name: true, xuType: true } },
          voucher: { select: { code: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.paymentOrder.count({ where: { userId: req.user.sub } }),
    ]);

    res.json({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

// ── Poll order status ──────────────────────────────────────
async function getOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const order = await prisma.paymentOrder.findFirst({
      where: { id, userId: req.user.sub },
      select: {
        id: true,
        orderCode: true,
        status: true,
        finalVnd: true,
        xuAmount: true,
        bonusXu: true,
        xuType: true,
        confirmedAt: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    if (!order) throw createError('Đơn hàng không tồn tại.', 404);

    // Auto-cancel expired PENDING orders
    if (order.status === 'PENDING' && order.expiresAt < new Date()) {
      await prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
      order.status = 'CANCELLED';
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
}

// ── Validate voucher (preview discount) ───────────────────
async function validateVoucher(req, res, next) {
  try {
    const { code, packageId } = req.body;
    if (!code || !packageId) throw createError('Vui lòng cung cấp mã voucher và gói xu.', 400);

    const pkg = await prisma.xuPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.isActive) throw createError('Gói xu không tồn tại.', 404);

    const now = new Date();
    const voucher = await prisma.voucher.findUnique({
      where: { code: code.toUpperCase().trim() },
    });

    if (!voucher || !voucher.isActive) throw createError('Mã voucher không hợp lệ.', 400);
    if (voucher.expiresAt && voucher.expiresAt < now) throw createError('Mã voucher đã hết hạn.', 400);
    if (voucher.totalUsage !== null && voucher.usageCount >= voucher.totalUsage) {
      throw createError('Mã voucher đã hết lượt sử dụng.', 400);
    }
    if (pkg.priceVnd < voucher.minOrderVnd) {
      throw createError(
        `Đơn hàng tối thiểu ${voucher.minOrderVnd.toLocaleString('vi-VN')}đ.`,
        400
      );
    }

    let discountVnd = 0;
    if (voucher.discountType === 'PERCENT') {
      discountVnd = Math.round((pkg.priceVnd * voucher.discountValue) / 100);
      if (voucher.maxDiscountVnd) discountVnd = Math.min(discountVnd, voucher.maxDiscountVnd);
    } else {
      discountVnd = Math.min(voucher.discountValue, pkg.priceVnd);
    }

    res.json({
      valid: true,
      voucher: { id: voucher.id, code: voucher.code, name: voucher.name },
      discountVnd,
      finalVnd: pkg.priceVnd - discountVnd,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getPackages, getBalance, createOrder, getMyOrders, getOrderStatus, validateVoucher };
