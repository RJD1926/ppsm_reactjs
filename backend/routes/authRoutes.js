const express = require('express');
const router = express.Router();
const { register, registerGuard, login, getMe, updateMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', register);
router.post('/register-guard', registerGuard);
router.post('/login', login);

// Protected routes
router.route('/me')
  .get(protect, getMe)
  .put(protect, updateMe);

module.exports = router;
