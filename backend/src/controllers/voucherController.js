const prisma = require('../config/db');
const { createError } = require('../middleware/errorHandler');

// ── Get public vouchers ────────────────────────────────────
async function getPublicVouchers(req, res, next) {
  try {
    const now = new Date();
    const vouchers = await prisma.voucher.findMany({
      where: {
        isActive: true,
        isPublic: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: {
        campaign: { select: { name: true, slug: true, startDate: true, endDate: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(vouchers);
  } catch (err) {
    next(err);
  }
}

// ── Get active campaigns ───────────────────────────────────
async function getActiveCampaigns(req, res, next) {
  try {
    const now = new Date();
    const campaigns = await prisma.campaign.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
      },
      include: {
        vouchers: {
          where: { isActive: true, isPublic: true },
          select: { id: true, code: true, name: true, discountType: true, discountValue: true },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    res.json(campaigns);
  } catch (err) {
    next(err);
  }
}

module.exports = { getPublicVouchers, getActiveCampaigns };
