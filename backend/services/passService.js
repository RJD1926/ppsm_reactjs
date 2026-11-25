const mongoose = require('mongoose');
const Pass = require('../models/Pass');
const Client = require('../models/Client');
const Gate = require('../models/Gate');
const User = require('../models/User');

/**
 * Helper to determine if a string is a valid MongoDB ObjectId
 */
const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

/**
 * Normalize pass type string to standard enum values
 */
const normalizePassType = (passType) => {
  if (!passType) return 'visitor';
  const pt = passType.toLowerCase().replace(/[\s-]/g, '_');
  if (
    [
      'visitor',
      'contractor',
      'cargo_crew',
      'official_inspector',
      'port_agent',
      'day_visitor'
    ].includes(pt)
  ) {
    return pt;
  }
  if (pt.includes('contractor')) return 'contractor';
  if (pt.includes('cargo') || pt.includes('crew')) return 'cargo_crew';
  if (pt.includes('inspector') || pt.includes('official')) return 'official_inspector';
  if (pt.includes('agent')) return 'port_agent';
  if (pt.includes('day')) return 'day_visitor';
  return 'visitor';
};

/**
 * Helper to compute validUntil from duration string if validUntil is not explicitly provided
 */
const computeValidUntil = (startDate, duration) => {
  const start = new Date(startDate || Date.now());
  const dur = (duration || '1 Day').toLowerCase();

  const result = new Date(start.getTime());
  if (dur.includes('hour')) {
    const hours = parseInt(dur, 10) || 8;
    result.setHours(result.getHours() + hours);
  } else if (dur.includes('week')) {
    const weeks = parseInt(dur, 10) || 1;
    result.setDate(result.getDate() + weeks * 7);
  } else if (dur.includes('day')) {
    const days = parseInt(dur, 10) || 1;
    result.setDate(result.getDate() + days);
  } else {
    // Default 1 day
    result.setDate(result.getDate() + 1);
  }
  return result;
};

/**
 * Create a new pass request
 */
const createPass = async (passData, requestingUser) => {
  const {
    passType,
    purpose,
    destination,
    duration = '1 Day',
    vehicleNumber,
    vehicleNo,
    visitDate,
    visitTime,
    validFrom,
    validUntil,
    gate,
    gateName,
    idProofType,
    idProofNumber,
    clientId
  } = passData;

  // Validation
  if (!purpose || !purpose.trim()) {
    const err = new Error('Purpose of visit is required');
    err.statusCode = 400;
    throw err;
  }

  // 1. Resolve User & Client links
  let linkedUser = null;
  let linkedClient = null;

  if (requestingUser.role === 'visitor') {
    linkedUser = requestingUser._id;
    linkedClient = await Client.findOne({ userId: requestingUser._id });
    if (!linkedClient && requestingUser.email) {
      linkedClient = await Client.findOne({ email: requestingUser.email.toLowerCase() });
    }
  } else if (requestingUser.role === 'admin' && clientId) {
    if (isValidObjectId(clientId)) {
      linkedClient = await Client.findById(clientId);
    }
    if (!linkedClient) {
      linkedClient = await Client.findOne({ clientId: String(clientId).trim().toUpperCase() });
    }
    if (linkedClient && linkedClient.userId) {
      linkedUser = linkedClient.userId;
    }
  }

  // Snapshot identity fields (prefer authenticated database record)
  const snapshotName =
    (linkedClient && linkedClient.name) ||
    (requestingUser && requestingUser.name) ||
    passData.visitorName ||
    passData.clientName ||
    'Visitor';

  const snapshotEmail =
    (linkedClient && linkedClient.email) ||
    (requestingUser && requestingUser.email) ||
    passData.email ||
    '';

  const snapshotPhone =
    (linkedClient && linkedClient.phone) ||
    (requestingUser && requestingUser.phone) ||
    passData.phone ||
    '';

  const snapshotCompany =
    (linkedClient && linkedClient.company) ||
    passData.company ||
    'Port Visiting Contractor';

  const snapshotIdProofType =
    (linkedClient && linkedClient.idProofType) || idProofType || 'aadhaar';

  const snapshotIdProofNumber =
    (linkedClient && linkedClient.idProofNumber) || idProofNumber || '';

  // 2. Resolve Gate
  let resolvedGateId = null;
  let resolvedGateName = gateName || 'Gate A - North Terminal';

  if (gate) {
    let targetGate = null;
    if (isValidObjectId(gate)) {
      targetGate = await Gate.findById(gate);
    }
    if (!targetGate) {
      targetGate = await Gate.findOne({
        $or: [
          { gateCode: String(gate).trim().toUpperCase() },
          { name: { $regex: String(gate).trim(), $options: 'i' } }
        ]
      });
    }

    if (targetGate) {
      resolvedGateId = targetGate._id;
      resolvedGateName = targetGate.name;
    } else {
      const err = new Error(`Designated Gate '${gate}' not found in port directory`);
      err.statusCode = 400;
      throw err;
    }
  } else {
    // Pick default active gate
    const defaultGate = await Gate.findOne({ status: 'open' });
    if (defaultGate) {
      resolvedGateId = defaultGate._id;
      resolvedGateName = defaultGate.name;
    }
  }

  // 3. Date Validation
  let visitDateInput = visitDate;
  if (visitDate && visitTime && !String(visitDate).includes('T')) {
    visitDateInput = `${String(visitDate).trim()}T${String(visitTime).trim()}`;
  }
  const parsedVisitDate = visitDateInput ? new Date(visitDateInput) : new Date();
  if (isNaN(parsedVisitDate.getTime())) {
    const err = new Error('Invalid visitDate format provided');
    err.statusCode = 400;
    throw err;
  }

  const parsedValidFrom = validFrom ? new Date(validFrom) : new Date(parsedVisitDate);
  if (isNaN(parsedValidFrom.getTime())) {
    const err = new Error('Invalid validFrom date format provided');
    err.statusCode = 400;
    throw err;
  }

  let parsedValidUntil = validUntil
    ? new Date(validUntil)
    : computeValidUntil(parsedValidFrom, duration);

  if (isNaN(parsedValidUntil.getTime())) {
    const err = new Error('Invalid validUntil date format provided');
    err.statusCode = 400;
    throw err;
  }

  if (parsedValidUntil.getTime() < parsedValidFrom.getTime()) {
    const err = new Error('validUntil cannot be earlier than validFrom date');
    err.statusCode = 400;
    throw err;
  }

  // 4. Generate unique passNumber (PP-2026-XXXX or PP-XXXX)
  let generatedPassNumber = '';
  let isUnique = false;
  let attempts = 0;
  while (!isUnique && attempts < 10) {
    const randNum = Math.floor(1000 + Math.random() * 9000);
    generatedPassNumber = `PP-2026-${randNum}`;
    const existing = await Pass.findOne({ passNumber: generatedPassNumber });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  const finalVehicleNumber = (vehicleNumber || vehicleNo || 'None (Walk-in)').trim();
  const normalizedType = normalizePassType(passType);

  const pass = await Pass.create({
    passNumber: generatedPassNumber,
    client: linkedClient ? linkedClient._id : null,
    user: linkedUser,
    visitorName: snapshotName.trim(),
    email: snapshotEmail.trim().toLowerCase(),
    phone: snapshotPhone.trim(),
    company: snapshotCompany.trim(),
    passType: normalizedType,
    purpose: purpose.trim(),
    destination: (destination || 'Berth 1 - Main Container Terminal').trim(),
    duration: (duration || '1 Day').trim(),
    vehicleNumber: finalVehicleNumber,
    status: 'pending', // Server controlled: initial status is always pending
    visitDate: parsedVisitDate,
    validFrom: parsedValidFrom,
    validUntil: parsedValidUntil,
    gate: resolvedGateId,
    gateName: resolvedGateName,
    idProofType: snapshotIdProofType,
    idProofNumber: snapshotIdProofNumber,
    qrCodeData: generatedPassNumber
  });

  return await getPassById(pass._id, requestingUser);
};

/**
 * Get all passes (Admin and Guard read access)
 */
const getAllPasses = async (queryParams = {}, requestingUser = null) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    status = '',
    passType = '',
    gate = '',
    visitDate = '',
    sort = '-createdAt'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const filter = {};

  if (status && status.toUpperCase() !== 'ALL') {
    filter.status = status.toLowerCase();
  }

  if (passType && passType.toUpperCase() !== 'ALL') {
    filter.passType = normalizePassType(passType);
  }

  if (gate && gate.toUpperCase() !== 'ALL') {
    filter.$or = [
      { gateName: { $regex: gate.trim(), $options: 'i' } }
    ];
  }

  if (visitDate) {
    const targetDate = new Date(visitDate);
    if (!isNaN(targetDate.getTime())) {
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      filter.visitDate = { $gte: startOfDay, $lte: endOfDay };
    }
  }

  if (search && search.trim()) {
    const searchRegex = { $regex: search.trim(), $options: 'i' };
    const searchConditions = [
      { passNumber: searchRegex },
      { visitorName: searchRegex },
      { company: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { vehicleNumber: searchRegex },
      { purpose: searchRegex },
      { destination: searchRegex },
      { gateName: searchRegex }
    ];

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
      delete filter.$or;
    } else {
      filter.$or = searchConditions;
    }
  }

  const [total, passes] = await Promise.all([
    Pass.countDocuments(filter),
    Pass.find(filter)
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('user', 'name email role')
      .populate('gate', 'gateCode gateLetter name sector status')
      .populate('approvedBy', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    passes,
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
 * Get passes belonging to the authenticated visitor
 */
const getMyPasses = async (queryParams = {}, requestingUser) => {
  const {
    page = 1,
    limit = 20,
    status = '',
    passType = '',
    search = '',
    sort = '-createdAt'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  // Find user's linked client if any
  const userClient = await Client.findOne({ userId: requestingUser._id });

  // Match passes owned by user ID or user's Client ID or email
  const ownershipConditions = [{ user: requestingUser._id }];
  if (userClient) {
    ownershipConditions.push({ client: userClient._id });
  }
  if (requestingUser.email) {
    ownershipConditions.push({ email: requestingUser.email.toLowerCase() });
  }

  const filter = {
    $or: ownershipConditions
  };

  if (status && status.toUpperCase() !== 'ALL') {
    filter.status = status.toLowerCase();
  }

  if (passType && passType.toUpperCase() !== 'ALL') {
    filter.passType = normalizePassType(passType);
  }

  if (search && search.trim()) {
    const searchRegex = { $regex: search.trim(), $options: 'i' };
    const searchConditions = [
      { passNumber: searchRegex },
      { purpose: searchRegex },
      { destination: searchRegex },
      { vehicleNumber: searchRegex },
      { gateName: searchRegex }
    ];
    filter.$and = [{ $or: ownershipConditions }, { $or: searchConditions }];
    delete filter.$or;
  }

  const [total, passes] = await Promise.all([
    Pass.countDocuments(filter),
    Pass.find(filter)
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('gate', 'gateCode gateLetter name sector status')
      .populate('approvedBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    passes,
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
 * Get pass by MongoDB ObjectId OR passNumber (e.g. PP-8021, PP-2026-9812)
 */
const getPassById = async (id, requestingUser = null) => {
  if (!id) {
    const err = new Error('Pass identifier is required');
    err.statusCode = 400;
    throw err;
  }

  let pass = null;

  if (isValidObjectId(id)) {
    pass = await Pass.findById(id)
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('user', 'name email role')
      .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
      .populate('approvedBy', 'name email role');
  }

  if (!pass) {
    pass = await Pass.findOne({ passNumber: id.trim().toUpperCase() })
      .populate('client', 'clientId name company email phone designation idProofType idProofNumber')
      .populate('user', 'name email role')
      .populate('gate', 'gateCode gateLetter name sector status clearanceLevel')
      .populate('approvedBy', 'name email role');
  }

  if (!pass) {
    const err = new Error(`Pass not found for identifier '${id}'`);
    err.statusCode = 404;
    throw err;
  }

  // Authorization check for visitors
  if (requestingUser && requestingUser.role === 'visitor') {
    const userMatches =
      pass.user &&
      (String(pass.user._id || pass.user) === String(requestingUser._id));

    const emailMatches =
      pass.email &&
      requestingUser.email &&
      pass.email.toLowerCase() === requestingUser.email.toLowerCase();

    if (!userMatches && !emailMatches) {
      const err = new Error('Access denied. You can only view your own passes.');
      err.statusCode = 403;
      throw err;
    }
  }

  return pass;
};

/**
 * Update pass (Visitor can update own pass only while in 'pending' state; Admin can edit permitted fields)
 */
const updatePass = async (id, updateData, requestingUser) => {
  const pass = await getPassById(id, requestingUser);

  const isAdmin = requestingUser && requestingUser.role === 'admin';
  const isVisitor = requestingUser && requestingUser.role === 'visitor';

  // Visitor lifecycle rule: only editable in 'pending' state
  if (isVisitor && pass.status !== 'pending') {
    const err = new Error(
      `Pass cannot be modified in its current status ('${pass.status}'). Only pending requests can be edited.`
    );
    err.statusCode = 400;
    throw err;
  }

  // Editable fields
  if (updateData.purpose && updateData.purpose.trim()) {
    pass.purpose = updateData.purpose.trim();
  }

  if (updateData.destination !== undefined) {
    pass.destination = updateData.destination.trim();
  }

  if (updateData.duration !== undefined) {
    pass.duration = updateData.duration.trim();
  }

  if (updateData.vehicleNumber !== undefined || updateData.vehicleNo !== undefined) {
    pass.vehicleNumber = (updateData.vehicleNumber || updateData.vehicleNo || 'None (Walk-in)').trim();
  }

  if (updateData.passType) {
    pass.passType = normalizePassType(updateData.passType);
  }

  // Gate update
  if (updateData.gate) {
    let targetGate = null;
    if (isValidObjectId(updateData.gate)) {
      targetGate = await Gate.findById(updateData.gate);
    }
    if (!targetGate) {
      targetGate = await Gate.findOne({
        $or: [
          { gateCode: String(updateData.gate).trim().toUpperCase() },
          { name: { $regex: String(updateData.gate).trim(), $options: 'i' } }
        ]
      });
    }

    if (targetGate) {
      pass.gate = targetGate._id;
      pass.gateName = targetGate.name;
    }
  }

  // Date updates
  if (updateData.visitDate) {
    const vd = new Date(updateData.visitDate);
    if (!isNaN(vd.getTime())) {
      pass.visitDate = vd;
    }
  }

  if (updateData.validFrom) {
    const vf = new Date(updateData.validFrom);
    if (!isNaN(vf.getTime())) {
      pass.validFrom = vf;
    }
  }

  if (updateData.validUntil) {
    const vu = new Date(updateData.validUntil);
    if (!isNaN(vu.getTime())) {
      if (pass.validFrom && vu.getTime() < new Date(pass.validFrom).getTime()) {
        const err = new Error('validUntil cannot be earlier than validFrom date');
        err.statusCode = 400;
        throw err;
      }
      pass.validUntil = vu;
    }
  }

  // ID proof updates for visitor
  if (updateData.idProofType) {
    pass.idProofType = updateData.idProofType.toLowerCase();
  }
  if (updateData.idProofNumber !== undefined) {
    pass.idProofNumber = updateData.idProofNumber.trim();
  }

  await pass.save();
  return await getPassById(pass._id, requestingUser);
};

/**
 * Cancel pass (Visitor or Admin)
 */
const cancelPass = async (id, requestingUser, cancelReason = '') => {
  const pass = await getPassById(id, requestingUser);

  const isVisitor = requestingUser && requestingUser.role === 'visitor';

  // Check if cancellation is permissible
  if (['used', 'expired', 'cancelled'].includes(pass.status)) {
    const err = new Error(
      `Pass cannot be cancelled because it is already '${pass.status}'`
    );
    err.statusCode = 400;
    throw err;
  }

  if (pass.status === 'active') {
    const err = new Error(
      'Pass cannot be cancelled while active inside port. Visitor must complete check-out first.'
    );
    err.statusCode = 400;
    throw err;
  }

  pass.status = 'cancelled';
  if (cancelReason && cancelReason.trim()) {
    pass.rejectReason = `Cancelled: ${cancelReason.trim()}`;
  }

  await pass.save();

  return {
    success: true,
    message: `Pass ${pass.passNumber} has been successfully cancelled`,
    data: pass
  };
};

/**
 * Approve pass (Admin only)
 */
const approvePass = async (id, requestingUser, options = {}) => {
  if (!id) {
    const err = new Error('Pass identifier is required');
    err.statusCode = 400;
    throw err;
  }

  // 1. Check pass existence
  const existingPass = await getPassById(id, requestingUser);

  // 2. Validate current state is 'pending'
  if (existingPass.status !== 'pending') {
    const err = new Error(
      `Cannot approve pass. Current status is '${existingPass.status}'. Only passes in 'pending' status can be approved.`
    );
    err.statusCode = 400;
    throw err;
  }

  const note = (options.authorizedByNote || options.note || options.comment || '').trim();

  // 3. Concurrency-safe atomic update
  const updatedPass = await Pass.findOneAndUpdate(
    { _id: existingPass._id, status: 'pending' },
    {
      $set: {
        status: 'approved',
        approvedBy: requestingUser._id,
        authorizedByNote: note,
        rejectReason: ''
      }
    },
    { new: true }
  );

  if (!updatedPass) {
    const err = new Error(
      'Pass approval failed due to a concurrent status update. The pass is no longer in pending status.'
    );
    err.statusCode = 409;
    throw err;
  }

  return await getPassById(updatedPass._id, requestingUser);
};

/**
 * Reject pass (Admin only)
 */
const rejectPass = async (id, requestingUser, options = {}) => {
  if (!id) {
    const err = new Error('Pass identifier is required');
    err.statusCode = 400;
    throw err;
  }

  const reason = (options.rejectReason || options.reason || options.comment || '').trim();
  if (!reason) {
    const err = new Error('Rejection reason is required');
    err.statusCode = 400;
    throw err;
  }

  // 1. Check pass existence
  const existingPass = await getPassById(id, requestingUser);

  // 2. Validate current state is 'pending'
  if (existingPass.status !== 'pending') {
    const err = new Error(
      `Cannot reject pass. Current status is '${existingPass.status}'. Only passes in 'pending' status can be rejected.`
    );
    err.statusCode = 400;
    throw err;
  }

  // 3. Concurrency-safe atomic update
  const updatedPass = await Pass.findOneAndUpdate(
    { _id: existingPass._id, status: 'pending' },
    {
      $set: {
        status: 'rejected',
        approvedBy: requestingUser._id,
        rejectReason: reason,
        authorizedByNote: ''
      }
    },
    { new: true }
  );

  if (!updatedPass) {
    const err = new Error(
      'Pass rejection failed due to a concurrent status update. The pass is no longer in pending status.'
    );
    err.statusCode = 409;
    throw err;
  }

  return await getPassById(updatedPass._id, requestingUser);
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
