const express = require('express');
const router = express.Router();
const { cassWebhook, sePayWebhook } = require('../controllers/paymentController');

// Webhook endpoints for auto payment confirmation
// These are called by payment providers (Casso, SePay)
router.post('/webhook/casso', cassWebhook);
router.post('/webhook/sepay', sePayWebhook);

module.exports = router;
