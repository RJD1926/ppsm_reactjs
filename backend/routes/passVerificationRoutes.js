const express = require('express');
const router = express.Router();
const passVerificationController = require('../controllers/passVerificationController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All verification routes require authentication
router.use(protect);

// Checkpoint Verification & Action Endpoints (Guard & Admin)
router.post('/verify', authorize('guard', 'admin'), passVerificationController.verifyPass);
router.post('/check-in', authorize('guard', 'admin'), passVerificationController.checkInPass);
router.post('/check-out', authorize('guard', 'admin'), passVerificationController.checkOutPass);

// Verification History (Guard & Admin)
router.get('/history', authorize('guard', 'admin'), passVerificationController.getHistory);

// Pass-specific audit history
router.get('/pass/:passId', authorize('guard', 'admin', 'visitor'), passVerificationController.getPassVerifications);

module.exports = router;
