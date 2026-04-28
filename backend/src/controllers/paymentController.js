const crypto = require('crypto');
const prisma = require('../config/db');
const { safeCompare } = require('../utils/crypto');

/**
 * Webhook endpoint for automatic payment confirmation
 * Supports: Casso, SePay
 *
 * Setup guides are in FINAL_DEPLOY_GUIDE.md
 */

// ── Casso Webhook ──────────────────────────────────────────
// https://casso.vn/docs/webhook
async function cassWebhook(req, res, next) {
  try {
    const signature = req.headers['x-casso-signature'] || '';
    const secret = process.env.CASSO_WEBHOOK_SECRET || '';

    if (secret) {
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (!safeCompare(signature, expectedSig)) {
        return res.status(401).json({ error: 'Invalid signature' });
      }
    }

    const { data } = req.body;
    if (!data || !Array.isArray(data)) return res.json({ ok: true });

    for (const txn of data) {
      await processPaymentNotification({
        amount: txn.amount,
        description: txn.description,
        txnRef: String(txn.id),
      });
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// ── SePay Webhook ──────────────────────────────────────────
// https://docs.sepay.vn/webhook.html
async function sePayWebhook(req, res, next) {
  try {
    const apiKey = req.headers['authorization'] || '';
    const secret = process.env.SEPAY_WEBHOOK_SECRET || '';

    if (secret && !safeCompare(apiKey, `Bearer ${secret}`)) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    const { transferAmount, content, referenceCode } = req.body;

    await processPaymentNotification({
      amount: transferAmount,
      description: content,
      txnRef: referenceCode,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

/**
 * Match incoming bank transaction to a pending order
 * by scanning the transfer content for the order code
 */
async function processPaymentNotification({ amount, description, txnRef }) {
  if (!description) return;

  // Find order code in transfer content (e.g., "Thanh toan XU20260428000101")
  const match = description.match(/XU\d{14,18}/i);
  if (!match) return;

  const orderCode = match[0].toUpperCase();

  const order = await prisma.paymentOrder.findUnique({ where: { orderCode } });
  if (!order || order.status !== 'PENDING') return;

  // Verify amount matches (allow small rounding)
  if (Math.abs(order.finalVnd - amount) > 1000) {
    console.warn(`[Webhook] Amount mismatch for ${orderCode}: expected ${order.finalVnd}, got ${amount}`);
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.paymentOrder.update({
      where: { orderCode },
      data: {
        status: 'COMPLETED',
        bankTxnRef: txnRef,
        confirmedAt: new Date(),
        confirmedBy: 'WEBHOOK',
      },
    });

    const xuField =
      order.xuType === 'TIKTOK' ? 'tiktokXu' : order.xuType === 'SHOPEE' ? 'shopeeXu' : 'generalXu';
    const totalXu = order.xuAmount + order.bonusXu;

    await tx.xuBalance.upsert({
      where: { userId: order.userId },
      create: { userId: order.userId, [xuField]: totalXu },
      update: { [xuField]: { increment: totalXu } },
    });
  });

  console.log(`[Webhook] Order ${orderCode} confirmed automatically via ${txnRef}`);
}

module.exports = { cassWebhook, sePayWebhook };
