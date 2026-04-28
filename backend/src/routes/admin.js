const express = require('express');
const router = express.Router();
const { authenticateAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/adminController');

// All admin routes require ADMIN role
router.use(authenticateAdmin);

// Dashboard
router.get('/dashboard', ctrl.getDashboard);

// Xu Packages
router.get('/xu-packages', ctrl.getXuPackages);
router.post('/xu-packages', ctrl.createXuPackage);
router.put('/xu-packages/:id', ctrl.updateXuPackage);
router.delete('/xu-packages/:id', ctrl.deleteXuPackage);

// Campaigns
router.get('/campaigns', ctrl.getCampaigns);
router.post('/campaigns', ctrl.createCampaign);
router.put('/campaigns/:id', ctrl.updateCampaign);
router.delete('/campaigns/:id', ctrl.deleteCampaign);

// Vouchers
router.get('/vouchers', ctrl.getVouchers);
router.post('/vouchers', ctrl.createVoucher);
router.put('/vouchers/:id', ctrl.updateVoucher);
router.delete('/vouchers/:id', ctrl.deleteVoucher);

// Orders
router.get('/orders', ctrl.getOrders);
router.post('/orders/:id/confirm', ctrl.confirmOrder);
router.post('/orders/:id/cancel', ctrl.cancelOrder);

// Users
router.get('/users', ctrl.getUsers);
router.patch('/users/:id/toggle-active', ctrl.toggleUserActive);

module.exports = router;
