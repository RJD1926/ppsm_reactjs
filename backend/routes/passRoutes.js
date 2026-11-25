const express = require('express');
const router = express.Router();
const passController = require('../controllers/passController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All pass routes require a valid JWT token
router.use(protect);

// Specific "/my" route for authenticated visitor
router.route('/my')
  .get(passController.getMyPasses);

// Admin and Guard approval and rejection endpoints
router.post('/:id/approve', authorize('admin', 'guard'), passController.approvePass);
router.post('/:id/reject', authorize('admin', 'guard'), passController.rejectPass);

// Cancellation route
router.patch('/:id/cancel', passController.cancelPass);

// Collection routes
router.route('/')
  .get(authorize('admin', 'guard'), passController.getAllPasses)
  .post(authorize('visitor', 'admin'), passController.createPass);

// Individual pass by ID or passNumber (e.g. PP-8021)
router.route('/:id')
  .get(passController.getPassById)
  .put(passController.updatePass);

module.exports = router;
