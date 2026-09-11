const mongoose = require('mongoose');
const Guard = require('../models/Guard');
const Gate = require('../models/Gate');
const User = require('../models/User');

/**
 * Helper to determine if a string is a valid MongoDB ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

/**
 * Normalize shift strings to standard enum values
 */
const normalizeShift = (shift) => {
  if (!shift) return { shift: 'day', shiftDisplay: 'Day Shift (06:00 - 18:00)' };
  const s = shift.toLowerCase();
  if (s.includes('night') || s.includes('22:00') || s.includes('18:00 - 06:00')) {
    return { shift: 'night', shiftDisplay: shift.trim() || 'Night Shift (18:00 - 06:00)' };
  }
  if (s.includes('evening') || s.includes('14:00 - 22:00')) {
    return { shift: 'evening', shiftDisplay: shift.trim() || 'Evening Shift (14:00 - 22:00)' };
  }
  if (s.includes('24/7') || s.includes('rotation') || s.includes('rotating')) {
    return { shift: 'rotating_24_7', shiftDisplay: shift.trim() || '24/7 Security Rotation' };
  }
  return { shift: 'day', shiftDisplay: shift.trim() || 'Day Shift (06:00 - 18:00)' };
};

/**
 * Normalize guard status strings to standard enum values
 */
const normalizeGuardStatus = (status) => {
  if (!status) return 'on_duty';
  const s = status.toLowerCase().replace(/[\s-/]/g, '_');
  if (['on_duty', 'off_duty', 'standby', 'active', 'inactive'].includes(s)) {
    return s;
  }
  if (s.includes('on') || s.includes('duty')) return 'on_duty';
  if (s.includes('standby')) return 'standby';
  if (s.includes('off')) return 'off_duty';
  if (s.includes('inactive')) return 'inactive';
  return 'on_duty';
};

/**
 * Get all guards with filtering, search, sorting, and pagination (Admin only)
 */
const getAllGuards = async (queryParams = {}) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    status = '',
    shift = '',
    gate = '',
    clearanceLevel = '',
    sort = '-createdAt'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const filter = {};

  if (status) {
    const normStatus = normalizeGuardStatus(status);
    filter.status = normStatus;
  }

  if (shift) {
    const { shift: normShift } = normalizeShift(shift);
    filter.shift = normShift;
  }

  if (clearanceLevel && clearanceLevel.trim()) {
    filter.clearanceLevel = { $regex: clearanceLevel.trim(), $options: 'i' };
  }

  if (gate && gate.trim()) {
    filter.$or = [
      { assignedGateName: { $regex: gate.trim(), $options: 'i' } }
    ];
  }

  if (search && search.trim()) {
    const searchRegex = { $regex: search.trim(), $options: 'i' };
    const searchConditions = [
      { name: searchRegex },
      { email: searchRegex },
      { badgeNumber: searchRegex },
      { phone: searchRegex },
      { assignedGateName: searchRegex },
      { shiftDisplay: searchRegex },
      { idProofNumber: searchRegex }
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
      delete filter.$or;
    } else {
      filter.$or = searchConditions;
    }
  }

  const [total, guards] = await Promise.all([
    Guard.countDocuments(filter),
    Guard.find(filter)
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    guards,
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
 * Get single guard by MongoDB ObjectId OR custom badgeNumber (e.g. PP-SEC-101, GRD-401)
 */
const getGuardById = async (id, requestingUser = null) => {
  if (!id) {
    const err = new Error('Guard ID is required');
    err.statusCode = 400;
    throw err;
  }

  let guard = null;

  if (isValidObjectId(id)) {
    guard = await Guard.findById(id)
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel');
  }

  if (!guard) {
    guard = await Guard.findOne({ badgeNumber: id.trim().toUpperCase() })
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel');
  }

  if (!guard) {
    const err = new Error(`Guard profile not found for identifier '${id}'`);
    err.statusCode = 404;
    throw err;
  }

  // Authorization check: if not admin, must be own profile
  if (requestingUser && requestingUser.role !== 'admin') {
    const userMatches =
      guard.userId &&
      guard.userId._id &&
      guard.userId._id.toString() === requestingUser._id.toString();

    const emailMatches =
      guard.email &&
      requestingUser.email &&
      guard.email.toLowerCase() === requestingUser.email.toLowerCase();

    if (!userMatches && !emailMatches) {
      const err = new Error('Access denied. You can only view your own guard profile.');
      err.statusCode = 403;
      throw err;
    }
  }

  return guard;
};

/**
 * Get guard profile for authenticated user (guard)
 */
const getGuardByUserId = async (userId, userEmail = null) => {
  let guard = await Guard.findOne({ userId })
    .populate('userId', 'name email role status')
    .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel');

  if (!guard && userEmail) {
    guard = await Guard.findOne({ email: userEmail.toLowerCase() })
      .populate('userId', 'name email role status')
      .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel');

    if (guard && !guard.userId) {
      guard.userId = userId;
      await guard.save();
    }
  }

  if (!guard) {
    const err = new Error('Guard profile not found for the authenticated user');
    err.statusCode = 404;
    throw err;
  }

  return guard;
};

/**
 * Create a new Guard with linked User account (Admin only)
 */
const createGuard = async (guardData) => {
  const {
    name,
    email,
    password,
    phone,
    address,
    badgeNumber,
    assignedGate,
    shift,
    shiftDisplay,
    status,
    clearanceLevel,
    idProofType,
    idProofNumber
  } = guardData;

  // Validation
  if (!name || !name.trim()) {
    const err = new Error('Guard name is required');
    err.statusCode = 400;
    throw err;
  }

  if (!email || !email.trim()) {
    const err = new Error('Email address is required');
    err.statusCode = 400;
    throw err;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    const err = new Error('Please provide a valid email address');
    err.statusCode = 400;
    throw err;
  }

  // Password validation (default to secure initial password if not provided by admin)
  const initialPassword = password || 'GuardPass123!';
  if (initialPassword.length < 6) {
    const err = new Error('Password must be at least 6 characters long');
    err.statusCode = 400;
    throw err;
  }

  // Check duplicate email in User and Guard
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const err = new Error(`Email '${normalizedEmail}' is already registered in user directory`);
    err.statusCode = 409;
    throw err;
  }

  const existingGuardEmail = await Guard.findOne({ email: normalizedEmail });
  if (existingGuardEmail) {
    const err = new Error(`Email '${normalizedEmail}' is already assigned to a guard profile`);
    err.statusCode = 409;
    throw err;
  }

  // Generate or validate badgeNumber
  let assignedBadge = badgeNumber ? badgeNumber.trim().toUpperCase() : null;
  if (assignedBadge) {
    const existingBadge = await Guard.findOne({ badgeNumber: assignedBadge });
    if (existingBadge) {
      const err = new Error(`Badge number '${assignedBadge}' is already assigned`);
      err.statusCode = 409;
      throw err;
    }
  } else {
    // Generate unique badge: PP-SEC-XXX or GRD-XXX
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      const randNum = Math.floor(101 + Math.random() * 899);
      assignedBadge = `PP-SEC-${randNum}`;
      const existing = await Guard.findOne({ badgeNumber: assignedBadge });
      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }
  }

  // Resolve assigned gate if passed
  let resolvedGateId = null;
  let resolvedGateName = 'Gate A - North Terminal';
  let targetGate = null;

  if (assignedGate) {
    if (isValidObjectId(assignedGate)) {
      targetGate = await Gate.findById(assignedGate);
    }
    if (!targetGate) {
      targetGate = await Gate.findOne({
        $or: [
          { gateCode: String(assignedGate).trim().toUpperCase() },
          { name: { $regex: String(assignedGate).trim(), $options: 'i' } }
        ]
      });
    }
    if (targetGate) {
      resolvedGateId = targetGate._id;
      resolvedGateName = targetGate.name;
    }
  }

  const { shift: normShift, shiftDisplay: normShiftDisplay } = normalizeShift(shift || shiftDisplay);
  const normStatus = normalizeGuardStatus(status);

  // Normalize ID proof type
  let normalizedIdProofType = 'aadhaar';
  if (idProofType) {
    const idt = idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      normalizedIdProofType = idt;
    }
  }

  // 1. Create User account with role 'guard'
  const passwordHash = await User.hashPassword(initialPassword);
  let createdUser = null;

  try {
    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'guard',
      phone: (phone || '').trim(),
      status: normStatus === 'inactive' ? 'inactive' : 'active'
    });

    // 2. Create Guard record
    const guard = await Guard.create({
      userId: createdUser._id,
      badgeNumber: assignedBadge,
      name: name.trim(),
      email: normalizedEmail,
      phone: (phone || '').trim(),
      address: (address || '').trim(),
      assignedGate: resolvedGateId,
      assignedGateName: resolvedGateName,
      shift: normShift,
      shiftDisplay: normShiftDisplay,
      status: normStatus,
      clearanceLevel: (clearanceLevel || '').trim() || 'Level 4 - High Security Maritime Access',
      idProofType: normalizedIdProofType,
      idProofNumber: (idProofNumber || '').trim(),
      joinedAt: guardData.joinedAt ? new Date(guardData.joinedAt) : new Date()
    });

    // 3. Synchronize Gate assignedGuard if assigned
    if (targetGate) {
      targetGate.assignedGuard = guard._id;
      await targetGate.save();
    }

    return await getGuardById(guard._id);
  } catch (error) {
    // Clean up created User if Guard creation failed
    if (createdUser && createdUser._id) {
      await User.findByIdAndDelete(createdUser._id);
    }
    throw error;
  }
};

/**
 * Update Guard details (Admin only)
 */
const updateGuard = async (id, updateData) => {
  const guard = await getGuardById(id);

  if (updateData.name && updateData.name.trim()) {
    guard.name = updateData.name.trim();
    if (guard.userId) {
      await User.findByIdAndUpdate(guard.userId._id || guard.userId, { name: guard.name });
    }
  }

  if (updateData.phone !== undefined) {
    guard.phone = updateData.phone.trim();
    if (guard.userId) {
      await User.findByIdAndUpdate(guard.userId._id || guard.userId, { phone: guard.phone });
    }
  }

  if (updateData.address !== undefined) {
    guard.address = updateData.address.trim();
  }

  if (updateData.clearanceLevel !== undefined) {
    guard.clearanceLevel = updateData.clearanceLevel.trim();
  }

  if (updateData.shift || updateData.shiftDisplay) {
    const { shift: normShift, shiftDisplay: normShiftDisplay } = normalizeShift(
      updateData.shift || updateData.shiftDisplay
    );
    guard.shift = normShift;
    guard.shiftDisplay = normShiftDisplay;
  }

  if (updateData.idProofType) {
    const idt = updateData.idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      guard.idProofType = idt;
    }
  }

  if (updateData.idProofNumber !== undefined) {
    guard.idProofNumber = updateData.idProofNumber.trim();
  }

  if (updateData.status) {
    const normStatus = normalizeGuardStatus(updateData.status);
    guard.status = normStatus;
    if (guard.userId) {
      const userStatus = normStatus === 'inactive' ? 'inactive' : 'active';
      await User.findByIdAndUpdate(guard.userId._id || guard.userId, { status: userStatus });
    }
  }

  if (updateData.email && updateData.email.trim()) {
    const normalizedEmail = updateData.email.trim().toLowerCase();
    if (normalizedEmail !== guard.email) {
      const dupUser = await User.findOne({ email: normalizedEmail });
      if (dupUser && String(dupUser._id) !== String(guard.userId?._id || guard.userId)) {
        const err = new Error(`Email '${normalizedEmail}' is already taken`);
        err.statusCode = 409;
        throw err;
      }
      guard.email = normalizedEmail;
      if (guard.userId) {
        await User.findByIdAndUpdate(guard.userId._id || guard.userId, { email: normalizedEmail });
      }
    }
  }

  if (updateData.badgeNumber && updateData.badgeNumber.trim()) {
    const newBadge = updateData.badgeNumber.trim().toUpperCase();
    if (newBadge !== guard.badgeNumber) {
      const dupBadge = await Guard.findOne({ badgeNumber: newBadge });
      if (dupBadge) {
        const err = new Error(`Badge number '${newBadge}' is already in use`);
        err.statusCode = 409;
        throw err;
      }
      guard.badgeNumber = newBadge;
    }
  }

  await guard.save();
  return await getGuardById(guard._id);
};

/**
 * Update authenticated Guard's own profile (whitelisted fields only)
 */
const updateGuardProfile = async (userId, userEmail, updateData) => {
  const guard = await getGuardByUserId(userId, userEmail);

  if (updateData.name && updateData.name.trim()) {
    guard.name = updateData.name.trim();
    await User.findByIdAndUpdate(userId, { name: guard.name });
  }

  if (updateData.phone !== undefined) {
    guard.phone = updateData.phone.trim();
    await User.findByIdAndUpdate(userId, { phone: guard.phone });
  }

  if (updateData.address !== undefined) {
    guard.address = updateData.address.trim();
  }

  if (updateData.idProofType) {
    const idt = updateData.idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      guard.idProofType = idt;
    }
  }

  if (updateData.idProofNumber !== undefined) {
    guard.idProofNumber = updateData.idProofNumber.trim();
  }

  await guard.save();
  return await getGuardById(guard._id);
};

/**
 * Update Guard Status (Admin only)
 */
const updateGuardStatus = async (id, status) => {
  const guard = await getGuardById(id);
  const normStatus = normalizeGuardStatus(status);

  guard.status = normStatus;
  await guard.save();

  if (guard.userId) {
    const userStatus = normStatus === 'inactive' ? 'inactive' : 'active';
    await User.findByIdAndUpdate(guard.userId._id || guard.userId, { status: userStatus });
  }

  return guard;
};

/**
 * Assign Guard to Gate (Admin only)
 */
const assignGateToGuard = async (guardId, gateIdentifier) => {
  const guard = await getGuardById(guardId);

  // If gateIdentifier is null or 'unassign', unassign the guard
  if (!gateIdentifier || gateIdentifier === 'unassign' || gateIdentifier === 'null') {
    if (guard.assignedGate) {
      await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, {
        assignedGuard: null
      });
    }
    guard.assignedGate = null;
    guard.assignedGateName = 'Unassigned';
    await guard.save();
    return await getGuardById(guard._id);
  }

  // Find target gate
  let targetGate = null;
  if (isValidObjectId(gateIdentifier)) {
    targetGate = await Gate.findById(gateIdentifier);
  }
  if (!targetGate) {
    targetGate = await Gate.findOne({
      $or: [
        { gateCode: String(gateIdentifier).trim().toUpperCase() },
        { name: { $regex: String(gateIdentifier).trim(), $options: 'i' } }
      ]
    });
  }

  if (!targetGate) {
    const err = new Error(`Gate not found for identifier '${gateIdentifier}'`);
    err.statusCode = 404;
    throw err;
  }

  // 1. If this Guard was previously assigned to a DIFFERENT gate, clear that gate's assignedGuard
  if (guard.assignedGate) {
    const oldGateId = guard.assignedGate._id || guard.assignedGate;
    if (String(oldGateId) !== String(targetGate._id)) {
      await Gate.findByIdAndUpdate(oldGateId, { assignedGuard: null });
    }
  }

  // 2. If the target Gate was previously assigned to ANOTHER guard, clear that other guard's assignedGate
  if (targetGate.assignedGuard && String(targetGate.assignedGuard) !== String(guard._id)) {
    await Guard.findByIdAndUpdate(targetGate.assignedGuard, {
      assignedGate: null,
      assignedGateName: 'Unassigned'
    });
  }

  // 3. Assign Guard to Gate
  guard.assignedGate = targetGate._id;
  guard.assignedGateName = targetGate.name;
  await guard.save();

  // 4. Assign Gate to Guard
  targetGate.assignedGuard = guard._id;
  await targetGate.save();

  return await getGuardById(guard._id);
};

/**
 * Soft delete / deactivate Guard (Admin only)
 */
const deleteGuard = async (id, options = {}) => {
  const guard = await getGuardById(id);

  if (options.permanent === true) {
    if (guard.assignedGate) {
      await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, {
        assignedGuard: null
      });
    }
    if (guard.userId) {
      await User.findByIdAndDelete(guard.userId._id || guard.userId);
    }
    await Guard.findByIdAndDelete(guard._id);

    return {
      success: true,
      message: `Guard profile '${guard.name}' (${guard.badgeNumber}) permanently deleted`,
      deleted: true,
      badgeNumber: guard.badgeNumber
    };
  }

  // Default: Soft deactivation
  guard.status = 'inactive';
  if (guard.assignedGate) {
    await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, {
      assignedGuard: null
    });
    guard.assignedGate = null;
    guard.assignedGateName = 'Unassigned';
  }
  await guard.save();

  // Deactivate linked User so they can no longer login
  if (guard.userId) {
    await User.findByIdAndUpdate(guard.userId._id || guard.userId, { status: 'inactive' });
  }

  return {
    success: true,
    message: `Guard profile '${guard.name}' (${guard.badgeNumber}) deactivated successfully`,
    guard
  };
};

module.exports = {
  getAllGuards,
  getGuardById,
  getGuardByUserId,
  createGuard,
  updateGuard,
  updateGuardProfile,
  updateGuardStatus,
  assignGateToGuard,
  deleteGuard
};
