const passVerificationService = require('../services/passVerificationService');

/**
 * @desc    Verify pass credential and gate clearance
 * @route   POST /api/pass-verifications/verify
 * @access  Private (Guard only)
 */
const verifyPass = async (req, res, next) => {
  try {
    const { passId, id, passNumber, qrCodeData, credential, remarks, note } = req.body || {};
    const targetIdentifier = passId || id || passNumber || qrCodeData || credential;

    if (!targetIdentifier) {
      return res.status(400).json({
        success: false,
        message: 'Pass identifier, pass number, or QR code data is required for verification'
      });
    }

    const result = await passVerificationService.verifyPass(
      targetIdentifier,
      req.user,
      { credential: credential || qrCodeData, remarks, note }
    );

    res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Check-in visitor pass at gate checkpoint (approved -> active)
 * @route   POST /api/pass-verifications/check-in
 * @access  Private (Guard only)
 */
const checkInPass = async (req, res, next) => {
  try {
    const { passId, id, passNumber, qrCodeData, remarks, note } = req.body || {};
    const targetIdentifier = passId || id || passNumber || qrCodeData;

    if (!targetIdentifier) {
      return res.status(400).json({
        success: false,
        message: 'Pass identifier, pass number, or QR code data is required for check-in'
      });
    }

    const result = await passVerificationService.checkInPass(
      targetIdentifier,
      req.user,
      { remarks, note }
    );

    res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Check-out visitor pass at gate checkpoint (active -> used)
 * @route   POST /api/pass-verifications/check-out
 * @access  Private (Guard only)
 */
const checkOutPass = async (req, res, next) => {
  try {
    const { passId, id, passNumber, qrCodeData, remarks, note } = req.body || {};
    const targetIdentifier = passId || id || passNumber || qrCodeData;

    if (!targetIdentifier) {
      return res.status(400).json({
        success: false,
        message: 'Pass identifier, pass number, or QR code data is required for check-out'
      });
    }

    const result = await passVerificationService.checkOutPass(
      targetIdentifier,
      req.user,
      { remarks, note }
    );

    res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Pass Verification History (Append-only audit trail)
 * @route   GET /api/pass-verifications/history
 * @access  Private (Guard & Admin)
 */
const getHistory = async (req, res, next) => {
  try {
    const result = await passVerificationService.getVerificationHistory(req.query, req.user);

    res.status(200).json({
      success: true,
      count: result.verifications.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.verifications
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get Verification History for a specific Pass
 * @route   GET /api/pass-verifications/pass/:passId
 * @access  Private (Guard, Admin, and Visitor owner)
 */
const getPassVerifications = async (req, res, next) => {
  try {
    const result = await passVerificationService.getPassVerifications(req.params.passId, req.user);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  verifyPass,
  checkInPass,
  checkOutPass,
  getHistory,
  getPassVerifications
};
