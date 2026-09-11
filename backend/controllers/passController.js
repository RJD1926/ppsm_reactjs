const passService = require('../services/passService');

/**
 * @desc    Create new pass request
 * @route   POST /api/passes
 * @access  Private (Visitor or Admin)
 */
const createPass = async (req, res, next) => {
  try {
    const pass = await passService.createPass(req.body, req.user);

    res.status(201).json({
      success: true,
      message: `Pass application submitted successfully. Identifier: ${pass.passNumber}`,
      data: pass
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get all passes with pagination, search, and filters
 * @route   GET /api/passes
 * @access  Private (Admin & Guard)
 */
const getAllPasses = async (req, res, next) => {
  try {
    const result = await passService.getAllPasses(req.query, req.user);

    res.status(200).json({
      success: true,
      count: result.passes.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.passes
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get all passes belonging to the authenticated visitor
 * @route   GET /api/passes/my
 * @access  Private (Visitor)
 */
const getMyPasses = async (req, res, next) => {
  try {
    const result = await passService.getMyPasses(req.query, req.user);

    res.status(200).json({
      success: true,
      count: result.passes.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.passes
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get pass by MongoDB ObjectId or passNumber (e.g. PP-8021)
 * @route   GET /api/passes/:id
 * @access  Private (Admin, Guard, or Visitor if owner)
 */
const getPassById = async (req, res, next) => {
  try {
    const pass = await passService.getPassById(req.params.id, req.user);

    res.status(200).json({
      success: true,
      data: pass
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update pass details (pending state only for visitor, or admin)
 * @route   PUT /api/passes/:id
 * @access  Private (Visitor owner or Admin)
 */
const updatePass = async (req, res, next) => {
  try {
    const pass = await passService.updatePass(req.params.id, req.body, req.user);

    res.status(200).json({
      success: true,
      message: 'Pass details updated successfully',
      data: pass
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Cancel pass request
 * @route   PATCH /api/passes/:id/cancel
 * @access  Private (Visitor owner or Admin)
 */
const cancelPass = async (req, res, next) => {
  try {
    const { reason, cancelReason } = req.body || {};
    const finalReason = reason || cancelReason || '';

    const result = await passService.cancelPass(req.params.id, req.user, finalReason);

    res.status(200).json(result);
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Approve pass request
 * @route   POST /api/passes/:id/approve
 * @access  Private (Admin only)
 */
const approvePass = async (req, res, next) => {
  try {
    const { authorizedByNote, note, comment } = req.body || {};
    const pass = await passService.approvePass(
      req.params.id,
      req.user,
      { authorizedByNote, note, comment }
    );

    res.status(200).json({
      success: true,
      message: `Pass ${pass.passNumber} has been successfully approved`,
      data: pass
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Reject pass request
 * @route   POST /api/passes/:id/reject
 * @access  Private (Admin only)
 */
const rejectPass = async (req, res, next) => {
  try {
    const { rejectReason, reason, comment } = req.body || {};
    const pass = await passService.rejectPass(
      req.params.id,
      req.user,
      { rejectReason, reason, comment }
    );

    res.status(200).json({
      success: true,
      message: `Pass ${pass.passNumber} has been rejected`,
      data: pass
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  createPass,
  getAllPasses,
  getMyPasses,
  getPassById,
  updatePass,
  cancelPass,
  approvePass,
  rejectPass
};
