const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All client routes require a valid JWT token
router.use(protect);

// Specific "/me" routes for authenticated visitor
router.route('/me')
  .get(clientController.getMyClientProfile)
  .put(clientController.updateMyClientProfile);

// Collection routes
router.route('/')
  .get(authorize('admin'), clientController.getClients)
  .post(authorize('admin'), clientController.createClient);

// Status update (Admin only)
router.patch('/:id/status', authorize('admin'), clientController.updateClientStatus);

// Individual client routes by ID or clientId
router.route('/:id')
  .get(clientController.getClientById)
  .put(clientController.updateClient)
  .delete(authorize('admin'), clientController.deleteClient);

module.exports = router;
