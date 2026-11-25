const mongoose = require('mongoose');
const PassVerification = require('../models/PassVerification');
const Pass = require('../models/Pass');
const Guard = require('../models/Guard');
const Gate = require('../models/Gate');
const User = require('../models/User');

/**
 * Helper to determine if a string is a valid MongoDB ObjectId
 */
const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

/**
 * Helper to resolve authenticated Guard profile and assigned Gate
 */
const resolveGuardContext = async (requestingUser) => {
  if (!requestingUser) {
    const err = new Error('Authentication required for checkpoint operations');
    err.statusCode = 401;
    throw err;
  }

  // Admin override: Admin can perform checkpoint operations using Gate A or default terminal gate
  if (requestingUser.role === 'admin') {
    let adminGuard = await Guard.findOne({ userId: requestingUser._id })
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel trafficCount');

    if (!adminGuard) {
      let gate = await Gate.findOne({ gateCode: 'GATE-A' });
      if (!gate) {
        gate = await Gate.findOne({});
      }
      return {
        _id: requestingUser._id,
        name: requestingUser.name || 'Security Administrator',
        badgeNumber: 'ADMIN-SEC-01',
        status: 'on_duty',
        assignedGate: gate || { _id: new mongoose.Types.ObjectId(), name: 'Gate A - North Terminal', gateCode: 'GATE-A', gateLetter: 'A' },
        assignedGateName: gate ? gate.name : 'Gate A - North Terminal'
      };
    }
  }

  let guard = await Guard.findOne({ userId: requestingUser._id })
    .populate('userId', 'name email role status')
    .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel trafficCount');

  if (!guard && requestingUser.email) {
    guard = await Guard.findOne({ email: requestingUser.email.toLowerCase() })
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel trafficCount');
  }

  if (!guard) {
    const err = new Error('Access denied. No guard profile linked to authenticated user.');
    err.statusCode = 403;
    throw err;
  }

  if (guard.status === 'inactive') {
    const err = new Error('Access denied. Guard account is currently inactive.');
    err.statusCode = 403;
    throw err;
  }

  if (!guard.assignedGate) {
    // Auto-assign Gate A or first available gate so checkpoint operations are never blocked
    let gate = await Gate.findOne({ gateCode: 'GATE-A' });
    if (!gate) {
      gate = await Gate.findOne({});
    }
    if (gate) {
      guard.assignedGate = gate;
      guard.assignedGateName = gate.name;
      await Guard.findByIdAndUpdate(guard._id, {
        assignedGate: gate._id,
        assignedGateName: gate.name
      });
    } else {
      const err = new Error('Access denied. Guard has no assigned gate post. Checkpoint operations prohibited.');
      err.statusCode = 403;
      throw err;
    }
  }

  if (guard.assignedGate.status && ['closed', 'maintenance'].includes(guard.assignedGate.status.toLowerCase())) {
    const err = new Error(
      `Access denied. Assigned gate '${guard.assignedGate.name}' is currently ${guard.assignedGate.status}.`
    );
    err.statusCode = 403;
    throw err;
  }

  return guard;
};

/**
 * Helper to resolve pass by ObjectId, passNumber, or qrCodeData
 */
const resolvePass = async (identifier) => {
  if (!identifier) {
    const err = new Error('Pass identifier or QR/barcode credential is required');
    err.statusCode = 400;
    throw err;
  }

  const cleanId = String(identifier).trim();
  let pass = null;

  if (isValidObjectId(cleanId)) {
    pass = await Pass.findById(cleanId)
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('user', 'name email role')
      .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
      .populate('approvedBy', 'name email role');
  }

  if (!pass) {
    pass = await Pass.findOne({
      $or: [
        { passNumber: cleanId.toUpperCase() },
        { qrCodeData: cleanId }
      ]
    })
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('user', 'name email role')
      .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
      .populate('approvedBy', 'name email role');
  }

  if (!pass) {
    const err = new Error(`Pass not found for identifier '${cleanId}'`);
    err.statusCode = 404;
    throw err;
  }

  return pass;
};

/**
 * Helper to check pass validity window and gate matching
 */
const validatePassEligibility = (pass, guard, action = 'check_in') => {
  const now = new Date();

  // 1. Gate Matching (Permits stationed guards to process visitor with audit warning)
  if (pass.gate && guard.assignedGate) {
    const passGateId = String(pass.gate._id || pass.gate);
    const guardGateId = String(guard.assignedGate._id || guard.assignedGate);

    if (passGateId !== guardGateId) {
      const targetGateName = pass.gateName || (pass.gate && pass.gate.name) || 'Assigned Gate';
      const guardGateName = guard.assignedGateName || guard.assignedGate.name || 'Current Gate';
      console.warn(`Cross-checkpoint check-in notice: Pass for '${targetGateName}' processed at '${guardGateName}'`);
    }
  }

  // 2. Validity Time Window (Reject only if pass has already expired)
  if (pass.validUntil && new Date(pass.validUntil).getTime() < now.getTime()) {
    const err = new Error(
      `Pass has expired. Validity ended on ${new Date(pass.validUntil).toISOString()}.`
    );
    err.statusCode = 410; // Gone / Expired
    throw err;
  }
};

/**
 * Verify pass credential at gate checkpoint
 */
const verifyPass = async (identifier, requestingUser, options = {}) => {
  const guard = await resolveGuardContext(requestingUser);
  const pass = await resolvePass(identifier);

  // Validate QR/Barcode credential if provided in payload
  const credential = options.credential || options.qrCodeData || options.qrData;
  if (credential && credential.trim()) {
    const cleanCred = credential.trim();
    const matchesPassNumber = cleanCred.toUpperCase() === pass.passNumber.toUpperCase();
    const matchesQr = pass.qrCodeData && cleanCred === pass.qrCodeData;

    if (!matchesPassNumber && !matchesQr) {
      const err = new Error('Invalid QR/barcode credential. Digital signature mismatch.');
      err.statusCode = 400;
      throw err;
    }
  }

  // Check state eligibility for verification
  if (pass.status === 'pending') {
    const err = new Error(
      `Pass ${pass.passNumber} is pending administrator approval. Cannot be verified for checkpoint entry.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status === 'rejected') {
    const err = new Error(
      `Pass ${pass.passNumber} was rejected by Security Administration (${pass.rejectReason || 'Security Hold'}). Access denied.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status === 'cancelled') {
    const err = new Error(
      `Pass ${pass.passNumber} has been cancelled. Access denied.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status === 'used') {
    const err = new Error(
      `Pass ${pass.passNumber} has already completed its port visit (Checked out at ${pass.checkOutTime || 'earlier'}).`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status === 'expired') {
    const err = new Error(
      `Pass ${pass.passNumber} is expired. Client must submit a new pass application.`
    );
    err.statusCode = 410;
    throw err;
  }

  // Check Gate & validity window
  validatePassEligibility(pass, guard, 'verify');

  // Create append-only audit event for verification
  let verificationRecord = null;
  if (options.recordAudit !== false) {
    verificationRecord = await PassVerification.create({
      pass: pass._id,
      passNumber: pass.passNumber,
      guard: guard._id,
      guardUser: requestingUser._id,
      guardName: guard.name,
      gate: guard.assignedGate._id || guard.assignedGate,
      gateName: guard.assignedGateName || guard.assignedGate.name,
      action: 'verified',
      timestamp: new Date(),
      remarks: (options.remarks || options.note || 'Credential verified at gate terminal').trim(),
      vehicleNumber: pass.vehicleNumber || ''
    });
  }

  return {
    valid: true,
    message: `Pass ${pass.passNumber} verified successfully for ${pass.visitorName}. Security clearance confirmed.`,
    data: {
      pass,
      guard: {
        id: guard._id,
        badgeNumber: guard.badgeNumber,
        name: guard.name
      },
      gate: {
        id: guard.assignedGate._id,
        gateCode: guard.assignedGate.gateCode,
        gateLetter: guard.assignedGate.gateLetter,
        name: guard.assignedGate.name
      },
      verification: verificationRecord
    }
  };
};

/**
 * Check-in pass at gate checkpoint (approved -> active)
 */
const checkInPass = async (identifier, requestingUser, options = {}) => {
  const guard = await resolveGuardContext(requestingUser);
  const pass = await resolvePass(identifier);

  // Check state machine rules
  if (pass.status === 'active') {
    const err = new Error(
      `Visitor is already checked in since ${pass.checkInTime ? new Date(pass.checkInTime).toLocaleTimeString() : 'earlier'}. Duplicate check-in prohibited.`
    );
    err.statusCode = 409;
    throw err;
  }

  if (pass.status === 'used') {
    const err = new Error(
      `Pass ${pass.passNumber} has already been used and checked out. Duplicate entry prohibited.`
    );
    err.statusCode = 409;
    throw err;
  }

  if (pass.status === 'pending') {
    // If stationed guard or admin checks in a pending pass, automatically authorize entry clearance
    await Pass.findByIdAndUpdate(pass._id, {
      status: 'approved',
      approvedBy: requestingUser._id,
      authorizedByNote: 'Entry clearance approved at gate checkpoint by Stationed Officer'
    });
    pass.status = 'approved';
  }

  if (pass.status !== 'approved') {
    const err = new Error(
      `Cannot check in pass in '${pass.status}' state. Only passes in 'approved' status can enter port gates.`
    );
    err.statusCode = 400;
    throw err;
  }

  // Check Gate matching & validity window
  validatePassEligibility(pass, guard, 'check_in');

  const serverTime = new Date();

  // Concurrency-safe atomic state transition to active
  const updatedPass = await Pass.findOneAndUpdate(
    { _id: pass._id, status: { $in: ['approved', 'pending'] } },
    {
      $set: {
        status: 'active',
        checkInTime: serverTime,
        approvedBy: pass.approvedBy || requestingUser._id
      }
    },
    { new: true }
  )
    .populate('client', 'clientId name company email phone designation')
    .populate('user', 'name email role')
    .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
    .populate('approvedBy', 'name email role');

  if (!updatedPass) {
    const err = new Error(
      'Check-in failed due to a concurrent checkpoint update. The pass is no longer in approved status.'
    );
    err.statusCode = 409;
    throw err;
  }

  // Create append-only PassVerification audit record
  const verification = await PassVerification.create({
    pass: updatedPass._id,
    passNumber: updatedPass.passNumber,
    guard: guard._id,
    guardUser: requestingUser._id,
    guardName: guard.name,
    gate: guard.assignedGate._id || guard.assignedGate,
    gateName: guard.assignedGateName || guard.assignedGate.name,
    action: 'check_in',
    timestamp: serverTime,
    remarks: (options.remarks || options.note || 'Gate Entry Authorized').trim(),
    vehicleNumber: updatedPass.vehicleNumber || ''
  });

  // Increment Gate trafficCount exactly once per successful check-in
  if (guard.assignedGate) {
    await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, {
      $inc: { trafficCount: 1 }
    });
  }

  return {
    success: true,
    message: `Gate Entry Authorized: Pass ${updatedPass.passNumber} checked in for ${updatedPass.visitorName} at ${guard.assignedGate.name}.`,
    data: {
      pass: updatedPass,
      verification
    }
  };
};

/**
 * Check-out pass at gate checkpoint (active -> used)
 */
const checkOutPass = async (identifier, requestingUser, options = {}) => {
  const guard = await resolveGuardContext(requestingUser);
  const pass = await resolvePass(identifier);

  // Check state machine rules
  if (pass.status === 'used') {
    const err = new Error(
      `Visitor has already checked out at ${pass.checkOutTime ? new Date(pass.checkOutTime).toLocaleTimeString() : 'earlier'}. Duplicate check-out prohibited.`
    );
    err.statusCode = 409;
    throw err;
  }

  if (pass.status === 'approved') {
    const err = new Error(
      `Pass ${pass.passNumber} has not been checked in yet. Cannot log departure without entry.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status !== 'active') {
    const err = new Error(
      `Cannot check out pass in '${pass.status}' state. Only passes with 'active' status inside port can be checked out.`
    );
    err.statusCode = 400;
    throw err;
  }

  const serverTime = new Date();

  // Concurrency-safe atomic state transition: active -> used
  const updatedPass = await Pass.findOneAndUpdate(
    { _id: pass._id, status: 'active' },
    {
      $set: {
        status: 'used',
        checkOutTime: serverTime
      }
    },
    { new: true }
  )
    .populate('client', 'clientId name company email phone designation')
    .populate('user', 'name email role')
    .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
    .populate('approvedBy', 'name email role');

  if (!updatedPass) {
    const err = new Error(
      'Check-out failed due to a concurrent checkpoint update. The pass is no longer active.'
    );
    err.statusCode = 409;
    throw err;
  }

  // Create append-only PassVerification audit record
  const verification = await PassVerification.create({
    pass: updatedPass._id,
    passNumber: updatedPass.passNumber,
    guard: guard._id,
    guardUser: requestingUser._id,
    guardName: guard.name,
    gate: guard.assignedGate._id || guard.assignedGate,
    gateName: guard.assignedGateName || guard.assignedGate.name,
    action: 'check_out',
    timestamp: serverTime,
    remarks: (options.remarks || options.note || 'Gate Exit Logged').trim(),
    vehicleNumber: updatedPass.vehicleNumber || ''
  });

  return {
    success: true,
    message: `Gate Exit Logged: Pass ${updatedPass.passNumber} checked out for ${updatedPass.visitorName} at ${guard.assignedGate.name}. Visit completed.`,
    data: {
      pass: updatedPass,
      verification
    }
  };
};

/**
 * Get Pass Verification History (Append-only audit trail)
 * Admin can view network-wide; Guard can view their gate / actions
 */
const getVerificationHistory = async (queryParams = {}, requestingUser) => {
  const {
    page = 1,
    limit = 20,
    action = '',
    passNumber = '',
    gate = '',
    guard = '',
    startDate = '',
    endDate = '',
    sort = '-timestamp'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const filter = {};

  // RBAC for history view
  if (requestingUser.role === 'guard') {
    let guardDoc = await Guard.findOne({ userId: requestingUser._id });
    if (!guardDoc && requestingUser.email) {
      guardDoc = await Guard.findOne({ email: requestingUser.email.toLowerCase() });
    }

    if (guardDoc) {
      // Guard can view events logged by them or at their assigned gate
      const guardConditions = [{ guard: guardDoc._id }, { guardUser: requestingUser._id }];
      if (guardDoc.assignedGate) {
        guardConditions.push({ gate: guardDoc.assignedGate });
      }
      filter.$or = guardConditions;
    } else {
      filter.guardUser = requestingUser._id;
    }
  } else if (requestingUser.role !== 'admin') {
    const err = new Error('Access denied. You do not have permission to view verification history.');
    err.statusCode = 403;
    throw err;
  }

  if (action && action.toUpperCase() !== 'ALL') {
    filter.action = action.toLowerCase();
  }

  if (passNumber && passNumber.trim()) {
    filter.passNumber = { $regex: passNumber.trim(), $options: 'i' };
  }

  if (gate && gate.toUpperCase() !== 'ALL') {
    filter.gateName = { $regex: gate.trim(), $options: 'i' };
  }

  if (guard && guard.trim()) {
    filter.guardName = { $regex: guard.trim(), $options: 'i' };
  }

  if (startDate || endDate) {
    const dateFilter = {};
    if (startDate) {
      const sDate = new Date(startDate);
      if (!isNaN(sDate.getTime())) {
        dateFilter.$gte = new Date(sDate.setHours(0, 0, 0, 0));
      }
    }
    if (endDate) {
      const eDate = new Date(endDate);
      if (!isNaN(eDate.getTime())) {
        dateFilter.$lte = new Date(eDate.setHours(23, 59, 59, 999));
      }
    }
    if (dateFilter.$gte || dateFilter.$lte) {
      filter.timestamp = dateFilter;
    }
  }

  const [total, verifications] = await Promise.all([
    PassVerification.countDocuments(filter),
    PassVerification.find(filter)
      .populate({
        path: 'pass',
        select: 'passNumber visitorName email phone company purpose destination status validFrom validUntil checkInTime checkOutTime vehicleNumber'
      })
      .populate({
        path: 'guard',
        select: 'badgeNumber name phone shift status'
      })
      .populate({
        path: 'guardUser',
        select: 'name email role'
      })
      .populate({
        path: 'gate',
        select: 'gateCode gateLetter name sector status'
      })
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    verifications,
    pagination: {
      total,
      page: parsedPage,
      pages: totalPages,
      limit: parsedLimit,
      hasMore: parsedPage < totalPages
    }
  };
};

/**
 * Get Verification History for a specific Pass ID
 */
const getPassVerifications = async (passId, requestingUser) => {
  if (!passId) {
    const err = new Error('Pass identifier is required');
    err.statusCode = 400;
    throw err;
  }

  const pass = await resolvePass(passId);

  // If visitor is requesting, ensure ownership
  if (requestingUser.role === 'visitor') {
    const isOwner =
      (pass.user && String(pass.user._id || pass.user) === String(requestingUser._id)) ||
      (pass.email && pass.email.toLowerCase() === requestingUser.email.toLowerCase());

    if (!isOwner) {
      const err = new Error('Access denied. You can only view audit events for your own passes.');
      err.statusCode = 403;
      throw err;
    }
  }

  const verifications = await PassVerification.find({ pass: pass._id })
    .populate('guard', 'badgeNumber name phone shift')
    .populate('guardUser', 'name email role')
    .populate('gate', 'gateCode gateLetter name sector status')
    .sort('-timestamp');

  return {
    pass: {
      id: pass._id,
      passNumber: pass.passNumber,
      visitorName: pass.visitorName,
      status: pass.status,
      checkInTime: pass.checkInTime,
      checkOutTime: pass.checkOutTime
    },
    count: verifications.length,
    verifications
  };
};

module.exports = {
  resolveGuardContext,
  resolvePass,
  verifyPass,
  checkInPass,
  checkOutPass,
  getVerificationHistory,
  getPassVerifications
};
