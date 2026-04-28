require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...');

  // ── Admin user ─────────────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@xumarket.vn';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
  const adminName = process.env.ADMIN_NAME || 'Admin';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        name: adminName,
        role: 'ADMIN',
        xuBalance: { create: {} },
      },
    });
    console.log(`✅ Admin created: ${admin.email}`);
  } else {
    console.log(`ℹ️  Admin already exists: ${adminEmail}`);
  }

  // ── Xu Packages ────────────────────────────────────────
  const xuPackages = [
    // TikTok Xu
    { name: '65 Xu TikTok', xuAmount: 65, bonusXu: 0, priceVnd: 10000, xuType: 'TIKTOK', sortOrder: 1 },
    { name: '330 Xu TikTok', xuAmount: 330, bonusXu: 10, priceVnd: 50000, xuType: 'TIKTOK', isPopular: true, sortOrder: 2 },
    { name: '660 Xu TikTok', xuAmount: 660, bonusXu: 30, priceVnd: 99000, xuType: 'TIKTOK', sortOrder: 3 },
    { name: '1320 Xu TikTok', xuAmount: 1320, bonusXu: 80, priceVnd: 199000, xuType: 'TIKTOK', sortOrder: 4 },
    { name: '3300 Xu TikTok', xuAmount: 3300, bonusXu: 250, priceVnd: 499000, xuType: 'TIKTOK', sortOrder: 5 },
    // Shopee Xu
    { name: '100 Xu Shopee', xuAmount: 100, bonusXu: 0, priceVnd: 20000, xuType: 'SHOPEE', sortOrder: 10 },
    { name: '500 Xu Shopee', xuAmount: 500, bonusXu: 20, priceVnd: 99000, xuType: 'SHOPEE', isPopular: true, sortOrder: 11 },
    { name: '1000 Xu Shopee', xuAmount: 1000, bonusXu: 60, priceVnd: 199000, xuType: 'SHOPEE', sortOrder: 12 },
    { name: '2500 Xu Shopee', xuAmount: 2500, bonusXu: 200, priceVnd: 499000, xuType: 'SHOPEE', sortOrder: 13 },
  ];

  for (const pkg of xuPackages) {
    const exists = await prisma.xuPackage.findFirst({ where: { name: pkg.name } });
    if (!exists) {
      await prisma.xuPackage.create({ data: pkg });
      console.log(`✅ Package: ${pkg.name}`);
    }
  }

  // ── Sample Campaign ────────────────────────────────────
  const campaign = await prisma.campaign.findUnique({ where: { slug: 'le-30-4' } });
  if (!campaign) {
    const c = await prisma.campaign.create({
      data: {
        name: 'Lễ 30/4 - Giảm giá đặc biệt',
        slug: 'le-30-4',
        description: 'Nhân dịp lễ 30/4, giảm giá tất cả các gói xu!',
        startDate: new Date('2026-04-28'),
        endDate: new Date('2026-05-01'),
        isActive: true,
      },
    });

    await prisma.voucher.create({
      data: {
        code: 'LE304',
        name: 'Giảm 10% dịp 30/4',
        description: 'Áp dụng cho đơn từ 50.000đ',
        discountType: 'PERCENT',
        discountValue: 10,
        maxDiscountVnd: 50000,
        minOrderVnd: 50000,
        totalUsage: 100,
        maxPerUser: 1,
        isPublic: true,
        expiresAt: new Date('2026-05-01T23:59:59'),
        campaignId: c.id,
      },
    });
    console.log(`✅ Campaign & Voucher: Lễ 30/4`);
  }

  console.log('✅ Seed complete!');
}

seed()
  .catch((err) => {
    console.error('❌ Seed error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
