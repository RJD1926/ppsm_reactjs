const guardService = require('../services/guardService');

/**
 * @desc    Get all guards with pagination, search, and status/shift filters
 * @route   GET /api/guards
 * @access  Private/Admin
 */
const getGuards = async (req, res, next) => {
  try {
    const result = await guardService.getAllGuards(req.query);

    res.status(200).json({
      success: true,
      count: result.guards.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.guards
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get authenticated guard's own profile
 * @route   GET /api/guards/me
 * @access  Private (Guard / Authenticated User)
 */
const getMyGuardProfile = async (req, res, next) => {
  try {
    const guard = await guardService.getGuardByUserId(req.user._id, req.user.email);

    res.status(200).json({
      success: true,
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get guard profile by ID or badgeNumber
 * @route   GET /api/guards/:id
 * @access  Private (Admin or Profile Owner)
 */
const getGuardById = async (req, res, next) => {
  try {
    const guard = await guardService.getGuardById(req.params.id, req.user);

    res.status(200).json({
      success: true,
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Create new Guard with linked User account
 * @route   POST /api/guards
 * @access  Private/Admin
 */
const createGuard = async (req, res, next) => {
  try {
    const guard = await guardService.createGuard(req.body);

    res.status(201).json({
      success: true,
      message: 'Guard account and profile created successfully',
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update authenticated guard's own profile
 * @route   PUT /api/guards/me
 * @access  Private (Guard / Authenticated User)
 */
const updateMyGuardProfile = async (req, res, next) => {
  try {
    const guard = await guardService.updateGuardProfile(
      req.user._id,
      req.user.email,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Guard profile updated successfully',
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update guard details
 * @route   PUT /api/guards/:id
 * @access  Private/Admin
 */
const updateGuard = async (req, res, next) => {
  try {
    const guard = await guardService.updateGuard(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: 'Guard details updated successfully',
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update guard status (on_duty, off_duty, standby, active, inactive)
 * @route   PATCH /api/guards/:id/status
 * @access  Private/Admin
 */
const updateGuardStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const guard = await guardService.updateGuardStatus(req.params.id, status);

    res.status(200).json({
      success: true,
      message: `Guard status updated to ${guard.status}`,
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Assign / Reassign Guard to Gate
 * @route   PATCH /api/guards/:id/assign-gate
 * @access  Private/Admin
 */
const assignGate = async (req, res, next) => {
  try {
    const { gateId, gateCode, gate } = req.body;
    const targetGate = gateId || gateCode || gate;

    const guard = await guardService.assignGateToGuard(req.params.id, targetGate);

    res.status(200).json({
      success: true,
      message: `Guard assigned to ${guard.assignedGateName || 'Gate'} successfully`,
      data: guard
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Deactivate / Soft-delete guard
 * @route   DELETE /api/guards/:id
 * @access  Private/Admin
 */
const deleteGuard = async (req, res, next) => {
  try {
    const permanent = req.query.permanent === 'true';
    const result = await guardService.deleteGuard(req.params.id, { permanent });

    res.status(200).json(result);
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  getGuards,
  getMyGuardProfile,
  getGuardById,
  createGuard,
  updateMyGuardProfile,
  updateGuard,
  updateGuardStatus,
  assignGate,
  deleteGuard
};
