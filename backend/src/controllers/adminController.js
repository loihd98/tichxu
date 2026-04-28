const prisma = require('../config/db');
const { createError } = require('../middleware/errorHandler');

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────
async function getDashboard(req, res, next) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      totalOrders,
      pendingOrders,
      todayOrders,
      revenueResult,
      todayRevenueResult,
      recentOrders,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.paymentOrder.count(),
      prisma.paymentOrder.count({ where: { status: 'PENDING' } }),
      prisma.paymentOrder.count({ where: { createdAt: { gte: today } } }),
      prisma.paymentOrder.aggregate({
        _sum: { finalVnd: true },
        where: { status: 'COMPLETED' },
      }),
      prisma.paymentOrder.aggregate({
        _sum: { finalVnd: true },
        where: { status: 'COMPLETED', confirmedAt: { gte: today } },
      }),
      prisma.paymentOrder.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          xuPackage: { select: { name: true, xuType: true } },
        },
      }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalOrders,
        pendingOrders,
        todayOrders,
        totalRevenue: revenueResult._sum.finalVnd || 0,
        todayRevenue: todayRevenueResult._sum.finalVnd || 0,
      },
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// XU PACKAGES CRUD
// ─────────────────────────────────────────────────────────────
async function getXuPackages(req, res, next) {
  try {
    const packages = await prisma.xuPackage.findMany({
      orderBy: [{ sortOrder: 'asc' }, { priceVnd: 'asc' }],
    });
    res.json(packages);
  } catch (err) {
    next(err);
  }
}

async function createXuPackage(req, res, next) {
  try {
    const { name, description, xuAmount, bonusXu, priceVnd, xuType, isActive, isPopular, sortOrder } = req.body;
    if (!name || !xuAmount || !priceVnd) throw createError('Tên, số xu và giá là bắt buộc.', 400);

    const pkg = await prisma.xuPackage.create({
      data: {
        name,
        description,
        xuAmount: parseInt(xuAmount),
        bonusXu: parseInt(bonusXu || 0),
        priceVnd: parseInt(priceVnd),
        xuType: xuType || 'GENERAL',
        isActive: isActive !== false,
        isPopular: isPopular === true,
        sortOrder: parseInt(sortOrder || 0),
      },
    });
    res.status(201).json(pkg);
  } catch (err) {
    next(err);
  }
}

async function updateXuPackage(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, xuAmount, bonusXu, priceVnd, xuType, isActive, isPopular, sortOrder } = req.body;

    const pkg = await prisma.xuPackage.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(xuAmount !== undefined && { xuAmount: parseInt(xuAmount) }),
        ...(bonusXu !== undefined && { bonusXu: parseInt(bonusXu) }),
        ...(priceVnd !== undefined && { priceVnd: parseInt(priceVnd) }),
        ...(xuType !== undefined && { xuType }),
        ...(isActive !== undefined && { isActive }),
        ...(isPopular !== undefined && { isPopular }),
        ...(sortOrder !== undefined && { sortOrder: parseInt(sortOrder) }),
      },
    });
    res.json(pkg);
  } catch (err) {
    next(err);
  }
}

async function deleteXuPackage(req, res, next) {
  try {
    const { id } = req.params;
    // Soft delete via isActive
    await prisma.xuPackage.update({ where: { id }, data: { isActive: false } });
    res.json({ message: 'Gói xu đã bị ẩn.' });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// CAMPAIGNS CRUD
// ─────────────────────────────────────────────────────────────
async function getCampaigns(req, res, next) {
  try {
    const campaigns = await prisma.campaign.findMany({
      include: { vouchers: { select: { id: true, code: true, name: true } } },
      orderBy: { startDate: 'desc' },
    });
    res.json(campaigns);
  } catch (err) {
    next(err);
  }
}

async function createCampaign(req, res, next) {
  try {
    const { name, description, bannerUrl, startDate, endDate, isActive } = req.body;
    if (!name || !startDate || !endDate) throw createError('Tên, ngày bắt đầu và kết thúc là bắt buộc.', 400);

    const slugify = require('slugify');
    const baseSlug = slugify(name, { lower: true, strict: true });
    const slug = `${baseSlug}-${Date.now()}`;

    const campaign = await prisma.campaign.create({
      data: { name, slug, description, bannerUrl, startDate: new Date(startDate), endDate: new Date(endDate), isActive: isActive !== false },
    });
    res.status(201).json(campaign);
  } catch (err) {
    next(err);
  }
}

async function updateCampaign(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, bannerUrl, startDate, endDate, isActive } = req.body;
    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(bannerUrl !== undefined && { bannerUrl }),
        ...(startDate !== undefined && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: new Date(endDate) }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(campaign);
  } catch (err) {
    next(err);
  }
}

async function deleteCampaign(req, res, next) {
  try {
    const { id } = req.params;
    await prisma.campaign.update({ where: { id }, data: { isActive: false } });
    res.json({ message: 'Chiến dịch đã bị ẩn.' });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// VOUCHERS CRUD
// ─────────────────────────────────────────────────────────────
async function getVouchers(req, res, next) {
  try {
    const vouchers = await prisma.voucher.findMany({
      include: { campaign: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(vouchers);
  } catch (err) {
    next(err);
  }
}

async function createVoucher(req, res, next) {
  try {
    const {
      code, name, description, discountType, discountValue,
      minOrderVnd, maxDiscountVnd, totalUsage, maxPerUser,
      isActive, isPublic, expiresAt, campaignId,
    } = req.body;

    if (!code || !name || !discountType || discountValue === undefined) {
      throw createError('Mã, tên, loại và giá trị giảm là bắt buộc.', 400);
    }

    const voucher = await prisma.voucher.create({
      data: {
        code: code.toUpperCase().trim(),
        name,
        description,
        discountType,
        discountValue: parseFloat(discountValue),
        minOrderVnd: parseInt(minOrderVnd || 0),
        maxDiscountVnd: maxDiscountVnd ? parseInt(maxDiscountVnd) : null,
        totalUsage: totalUsage ? parseInt(totalUsage) : null,
        maxPerUser: parseInt(maxPerUser || 1),
        isActive: isActive !== false,
        isPublic: isPublic !== false,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        campaignId: campaignId || null,
      },
    });
    res.status(201).json(voucher);
  } catch (err) {
    if (err.code === 'P2002') return next(createError('Mã voucher đã tồn tại.', 409));
    next(err);
  }
}

async function updateVoucher(req, res, next) {
  try {
    const { id } = req.params;
    const {
      name, description, discountType, discountValue,
      minOrderVnd, maxDiscountVnd, totalUsage, maxPerUser,
      isActive, isPublic, expiresAt, campaignId,
    } = req.body;

    const voucher = await prisma.voucher.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(discountType !== undefined && { discountType }),
        ...(discountValue !== undefined && { discountValue: parseFloat(discountValue) }),
        ...(minOrderVnd !== undefined && { minOrderVnd: parseInt(minOrderVnd) }),
        ...(maxDiscountVnd !== undefined && { maxDiscountVnd: maxDiscountVnd ? parseInt(maxDiscountVnd) : null }),
        ...(totalUsage !== undefined && { totalUsage: totalUsage ? parseInt(totalUsage) : null }),
        ...(maxPerUser !== undefined && { maxPerUser: parseInt(maxPerUser) }),
        ...(isActive !== undefined && { isActive }),
        ...(isPublic !== undefined && { isPublic }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
        ...(campaignId !== undefined && { campaignId: campaignId || null }),
      },
    });
    res.json(voucher);
  } catch (err) {
    next(err);
  }
}

async function deleteVoucher(req, res, next) {
  try {
    const { id } = req.params;
    await prisma.voucher.update({ where: { id }, data: { isActive: false } });
    res.json({ message: 'Voucher đã bị ẩn.' });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// ORDERS MANAGEMENT
// ─────────────────────────────────────────────────────────────
async function getOrders(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, parseInt(req.query.limit || '20', 10));
    const skip = (page - 1) * limit;
    const { status, search } = req.query;

    const where = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { orderCode: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.paymentOrder.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, zaloPhone: true } },
          xuPackage: { select: { name: true, xuType: true } },
          voucher: { select: { code: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.paymentOrder.count({ where }),
    ]);

    res.json({ orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
}

async function confirmOrder(req, res, next) {
  try {
    const { id } = req.params;
    const { bankTxnRef, adminNote } = req.body;

    const order = await prisma.paymentOrder.findUnique({ where: { id } });
    if (!order) throw createError('Đơn hàng không tồn tại.', 404);
    if (order.status === 'COMPLETED') throw createError('Đơn hàng đã được xác nhận.', 400);
    if (order.status === 'CANCELLED') throw createError('Đơn hàng đã bị hủy.', 400);

    // Update order and xu balance in transaction
    await prisma.$transaction(async (tx) => {
      await tx.paymentOrder.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          bankTxnRef,
          adminNote,
          confirmedAt: new Date(),
          confirmedBy: req.user.sub,
        },
      });

      // Add xu to user balance
      const xuField = order.xuType === 'TIKTOK' ? 'tiktokXu' : order.xuType === 'SHOPEE' ? 'shopeeXu' : 'generalXu';
      const totalXu = order.xuAmount + order.bonusXu;

      await tx.xuBalance.upsert({
        where: { userId: order.userId },
        create: { userId: order.userId, [xuField]: totalXu },
        update: { [xuField]: { increment: totalXu } },
      });
    });

    res.json({ message: `Đã xác nhận đơn hàng ${order.orderCode}.` });
  } catch (err) {
    next(err);
  }
}

async function cancelOrder(req, res, next) {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const order = await prisma.paymentOrder.findUnique({ where: { id } });
    if (!order) throw createError('Đơn hàng không tồn tại.', 404);
    if (order.status === 'COMPLETED') throw createError('Không thể hủy đơn hàng đã hoàn thành.', 400);

    await prisma.$transaction(async (tx) => {
      await tx.paymentOrder.update({
        where: { id },
        data: { status: 'CANCELLED', adminNote },
      });

      // Refund voucher usage count if applicable
      if (order.voucherId) {
        await tx.voucher.update({
          where: { id: order.voucherId },
          data: { usageCount: { decrement: 1 } },
        });
      }
    });

    res.json({ message: 'Đã hủy đơn hàng.' });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// USERS MANAGEMENT
// ─────────────────────────────────────────────────────────────
async function getUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, parseInt(req.query.limit || '20', 10));
    const skip = (page - 1) * limit;
    const { search } = req.query;

    const where = { role: 'USER' };
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, email: true, name: true, phone: true,
          zaloPhone: true, isActive: true, createdAt: true,
          xuBalance: true,
          _count: { select: { paymentOrders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
}

async function toggleUserActive(req, res, next) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw createError('Người dùng không tồn tại.', 404);
    if (user.role === 'ADMIN') throw createError('Không thể khóa tài khoản admin.', 403);

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, isActive: true },
    });
    res.json({ message: updated.isActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getXuPackages, createXuPackage, updateXuPackage, deleteXuPackage,
  getCampaigns, createCampaign, updateCampaign, deleteCampaign,
  getVouchers, createVoucher, updateVoucher, deleteVoucher,
  getOrders, confirmOrder, cancelOrder,
  getUsers, toggleUserActive,
};
