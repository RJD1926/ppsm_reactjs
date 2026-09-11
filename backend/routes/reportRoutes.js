const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All report & analytics endpoints require authentication
router.use(protect);

// Dashboard routes
router.get('/dashboard', authorize('admin', 'guard'), reportController.getDashboardStats);
router.get('/dashboard/admin', authorize('admin'), reportController.getAdminDashboardStats);
router.get('/dashboard/guard', authorize('guard', 'admin'), reportController.getGuardDashboardStats);

// Pass statistics
router.get('/passes/stats', authorize('admin', 'guard'), reportController.getPassStatistics);

// Client / Visitor statistics
router.get('/clients/stats', authorize('admin'), reportController.getClientStatistics);

// Gate traffic reports
router.get('/gates/traffic', authorize('admin', 'guard'), reportController.getGateTrafficReport);

// Checkpoint metrics (check-in / check-out / stay duration)
router.get('/checkpoints/stats', authorize('admin', 'guard'), reportController.getCheckpointStatistics);

// General date-filtered pass report summary
router.get('/summary', authorize('admin', 'guard'), reportController.getReportSummary);

// Security audit & verification summary
router.get('/audit/summary', authorize('admin'), reportController.getAuditSummary);

module.exports = router;
