const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/voucherController');

router.get('/', ctrl.getPublicVouchers);
router.get('/campaigns', ctrl.getActiveCampaigns);

module.exports = router;
