const express = require('express');
const router = express.Router();
const guardController = require('../controllers/guardController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All guard routes require a valid JWT token
router.use(protect);

// Specific "/me" routes for authenticated guard
router.route('/me')
  .get(guardController.getMyGuardProfile)
  .put(guardController.updateMyGuardProfile);

// Guard collection routes
router.route('/')
  .get(authorize('admin', 'guard'), guardController.getGuards)
  .post(authorize('admin'), guardController.createGuard);

// Status and Gate assignment actions (Admin only)
router.patch('/:id/status', authorize('admin'), guardController.updateGuardStatus);
router.patch('/:id/assign-gate', authorize('admin'), guardController.assignGate);

// Individual guard routes by ID or badgeNumber
router.route('/:id')
  .get(guardController.getGuardById)
  .put(authorize('admin'), guardController.updateGuard)
  .delete(authorize('admin'), guardController.deleteGuard);

module.exports = router;
