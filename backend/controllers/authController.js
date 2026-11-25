const authService = require('../services/authService');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const {
      name,
      visitorProfile,
      email,
      password,
      phone,
      mobileNumber,
      countryCode,
      role,
      visitorId,
      clientId,
      gender,
      dateOfBirth,
      idProofType,
      idProofNumber,
      address,
      company,
      designation
    } = req.body;

    // Support both canonical name/phone and legacy frontend fields (visitorProfile/mobileNumber)
    const displayName = name || visitorProfile;
    const displayPhone = phone || mobileNumber;

    const result = await authService.registerUser({
      name: displayName,
      email,
      password,
      phone: displayPhone,
      countryCode,
      role,
      visitorId,
      clientId,
      gender,
      dateOfBirth: dateOfBirth || req.body.dob,
      idProofType,
      idProofNumber,
      address,
      company,
      designation
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Register a new guard officer for any port gate (Gate A - Gate D)
 * @route   POST /api/auth/register-guard
 * @access  Public
 */
const registerGuard = async (req, res, next) => {
  try {
    const result = await authService.registerGuardAccount(req.body);

    res.status(201).json({
      success: true,
      message: 'Guard registration successful',
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser({ email, password });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me
 * @access  Private (Protected by JWT)
 */
const getMe = async (req, res, next) => {
  try {
    const userProfile = await authService.getUserProfile(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        user: userProfile
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update currently authenticated user's profile
 * @route   PUT /api/auth/me
 * @access  Private (Protected by JWT)
 */
const updateMe = async (req, res, next) => {
  try {
    const userProfile = await authService.updateUserProfile(req.user._id, req.body);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: userProfile
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  register,
  registerGuard,
  login,
  getMe,
  updateMe
};
