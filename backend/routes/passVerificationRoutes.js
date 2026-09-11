const express = require('express');
const router = express.Router();
const passVerificationController = require('../controllers/passVerificationController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All verification routes require authentication
router.use(protect);

// Checkpoint Verification & Action Endpoints (Guard only)
router.post('/verify', authorize('guard'), passVerificationController.verifyPass);
router.post('/check-in', authorize('guard'), passVerificationController.checkInPass);
router.post('/check-out', authorize('guard'), passVerificationController.checkOutPass);

// Verification History (Guard & Admin)
router.get('/history', authorize('guard', 'admin'), passVerificationController.getHistory);

// Pass-specific audit history
router.get('/pass/:passId', authorize('guard', 'admin', 'visitor'), passVerificationController.getPassVerifications);

module.exports = router;
