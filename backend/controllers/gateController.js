const gateService = require('../services/gateService');

/**
 * @desc    Get all gates
 * @route   GET /api/gates
 * @access  Private (Admin & Guard)
 */
const getGates = async (req, res, next) => {
  try {
    const result = await gateService.getAllGates(req.query);

    res.status(200).json({
      success: true,
      count: result.gates.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.gates
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get gate by ID or gateCode (e.g. GATE-A)
 * @route   GET /api/gates/:id
 * @access  Private (Admin & Guard)
 */
const getGateById = async (req, res, next) => {
  try {
    const gate = await gateService.getGateById(req.params.id);

    res.status(200).json({
      success: true,
      data: gate
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Create new gate
 * @route   POST /api/gates
 * @access  Private/Admin
 */
const createGate = async (req, res, next) => {
  try {
    const gate = await gateService.createGate(req.body);

    res.status(201).json({
      success: true,
      message: 'Gate created successfully',
      data: gate
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update gate details
 * @route   PUT /api/gates/:id
 * @access  Private/Admin
 */
const updateGate = async (req, res, next) => {
  try {
    const gate = await gateService.updateGate(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: 'Gate updated successfully',
      data: gate
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update gate status
 * @route   PATCH /api/gates/:id/status
 * @access  Private/Admin
 */
const updateGateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const gate = await gateService.updateGateStatus(req.params.id, status);

    res.status(200).json({
      success: true,
      message: `Gate status updated to ${gate.status}`,
      data: gate
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Delete gate
 * @route   DELETE /api/gates/:id
 * @access  Private/Admin
 */
const deleteGate = async (req, res, next) => {
  try {
    const result = await gateService.deleteGate(req.params.id);

    res.status(200).json(result);
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  getGates,
  getGateById,
  createGate,
  updateGate,
  updateGateStatus,
  deleteGate
};
