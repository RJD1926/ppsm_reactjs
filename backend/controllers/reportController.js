const reportService = require('../services/reportService');

/**
 * @desc    Get Role-Aware Dashboard Statistics (Admin or Guard)
 * @route   GET /api/reports/dashboard
 * @access  Private (Admin & Guard)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      const stats = await reportService.getAdminDashboardStats();
      return res.status(200).json({
        success: true,
        role: 'admin',
        data: stats
      });
    } else if (req.user.role === 'guard') {
      const stats = await reportService.getGuardDashboardStats(req.user);
      return res.status(200).json({
        success: true,
        role: 'guard',
        data: stats
      });
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Dashboard analytics restricted to administrative and security personnel.'
      });
    }
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Admin Dashboard Statistics
 * @route   GET /api/reports/dashboard/admin
 * @access  Private (Admin only)
 */
const getAdminDashboardStats = async (req, res, next) => {
  try {
    const stats = await reportService.getAdminDashboardStats();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Guard Dashboard Statistics
 * @route   GET /api/reports/dashboard/guard
 * @access  Private (Guard & Admin)
 */
const getGuardDashboardStats = async (req, res, next) => {
  try {
    const stats = await reportService.getGuardDashboardStats(req.user);
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Pass Metrics Breakdown
 * @route   GET /api/reports/passes/stats
 * @access  Private (Admin & Guard)
 */
const getPassStatistics = async (req, res, next) => {
  try {
    const stats = await reportService.getPassStatistics(req.query);
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Client & Visitor Statistics
 * @route   GET /api/reports/clients/stats
 * @access  Private (Admin only)
 */
const getClientStatistics = async (req, res, next) => {
  try {
    const stats = await reportService.getClientStatistics();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Gate Traffic Report & Throughput
 * @route   GET /api/reports/gates/traffic
 * @access  Private (Admin & Guard)
 */
const getGateTrafficReport = async (req, res, next) => {
  try {
    const stats = await reportService.getGateTrafficReport();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Checkpoint Check-In / Check-Out Metrics & Average Stay Duration
 * @route   GET /api/reports/checkpoints/stats
 * @access  Private (Admin & Guard)
 */
const getCheckpointStatistics = async (req, res, next) => {
  try {
    const stats = await reportService.getCheckpointStatistics();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Date-Filtered General Pass Report Summary
 * @route   GET /api/reports/summary
 * @access  Private (Admin & Guard)
 */
const getReportSummary = async (req, res, next) => {
  try {
    const result = await reportService.getReportSummary(req.query);
    res.status(200).json({
      success: true,
      summary: result.summary,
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
 * @desc    Get Verification Audit Summary
 * @route   GET /api/reports/audit/summary
 * @access  Private (Admin only)
 */
const getAuditSummary = async (req, res, next) => {
  try {
    const stats = await reportService.getAuditSummary();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAdminDashboardStats,
  getGuardDashboardStats,
  getPassStatistics,
  getClientStatistics,
  getGateTrafficReport,
  getCheckpointStatistics,
  getReportSummary,
  getAuditSummary
};
