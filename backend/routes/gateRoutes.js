const express = require('express');
const router = express.Router();
const gateController = require('../controllers/gateController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All gate routes require a valid JWT token
router.use(protect);

// Gates collection
router.route('/')
  .get(authorize('admin', 'guard', 'visitor'), gateController.getGates)
  .post(authorize('admin'), gateController.createGate);

// Gate status update (Admin only)
router.patch('/:id/status', authorize('admin'), gateController.updateGateStatus);

// Individual gate by ID or gateCode
router.route('/:id')
  .get(authorize('admin', 'guard', 'visitor'), gateController.getGateById)
  .put(authorize('admin'), gateController.updateGate)
  .delete(authorize('admin'), gateController.deleteGate);

module.exports = router;
