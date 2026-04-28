const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { orderLimiter } = require('../middleware/rateLimiter');
const ctrl = require('../controllers/xuController');

// Public
router.get('/packages', ctrl.getPackages);

// Authenticated
router.get('/balance', authenticate, ctrl.getBalance);
router.post('/orders', authenticate, orderLimiter, ctrl.createOrder);
router.get('/orders', authenticate, ctrl.getMyOrders);
router.get('/orders/:id/status', authenticate, ctrl.getOrderStatus);
router.post('/voucher/validate', authenticate, ctrl.validateVoucher);

module.exports = router;
