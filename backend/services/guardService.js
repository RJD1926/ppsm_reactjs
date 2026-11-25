const mongoose = require('mongoose');
const Guard = require('../models/Guard');
const Gate = require('../models/Gate');
const User = require('../models/User');
const Client = require('../models/Client');
const {
  normalizeAndValidateIdProof,
  normalizeAndValidatePhone,
  findExistingByPhone,
  parseStoredPhone
} = require('../utils/clientValidation');

/**
 * Resolve a Gate document by ObjectId, gateCode (e.g. GATE-B), or gate name.
 */
const resolveGateByInput = async (gateInput) => {
  if (!gateInput) return null;
  const raw = String(gateInput).trim();
  if (!raw) return null;

  if (isValidObjectId(raw)) {
    const byId = await Gate.findById(raw);
    if (byId) return byId;
  }

  let targetGate = await Gate.findOne({
    $or: [
      { gateCode: raw.toUpperCase() },
      { name: { $regex: `^${raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, $options: 'i' } }
    ]
  });

  if (!targetGate) {
    const gateMatch = raw.match(/^(?:gate[\s-]*)?([A-Z])$/i);
    if (gateMatch) {
      targetGate = await Gate.findOne({ gateLetter: gateMatch[1].toUpperCase() });
    }
  }

  return targetGate;
};

/**
 * Assign or unassign a Gate on a Guard document and sync Gate.assignedGuard.
 */
const applyGateAssignment = async (guard, targetGateInput) => {
  if (
    !targetGateInput ||
    ['unassign', 'null', 'unassigned gate', 'unassigned'].includes(String(targetGateInput).trim().toLowerCase())
  ) {
    if (guard.assignedGate) {
      await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, {
        assignedGuard: null
      });
    }
    guard.assignedGate = null;
    guard.assignedGateName = 'Unassigned';
    return;
  }

  const targetGate = await resolveGateByInput(targetGateInput);
  if (targetGate) {
    if (guard.assignedGate && String(guard.assignedGate._id || guard.assignedGate) !== String(targetGate._id)) {
      await Gate.findByIdAndUpdate(guard.assignedGate._id || guard.assignedGate, { assignedGuard: null });
    }
    guard.assignedGate = targetGate._id;
    guard.assignedGateName = targetGate.name;
    targetGate.assignedGuard = guard._id;
    await targetGate.save();
  }
};

/**
 * Ensure a normalized ISD + 10-digit phone number is not already assigned to another Guard or User
 * (allowing unchanged seeded numbers during non-phone edits).
 */
const ensureUniqueGuardPhone = async (
  phoneInfo,
  excludeGuardId = null,
  excludeUserId = null,
  existingPhone = ''
) => {
  if (!phoneInfo || !phoneInfo.localNumber) return;

  if (existingPhone) {
    const currentParsed = parseStoredPhone(existingPhone);
    if (
      currentParsed.countryCode === phoneInfo.countryCode &&
      currentParsed.localNumber === phoneInfo.localNumber
    ) {
      return;
    }
  }

  const rawGuardId = (excludeGuardId && excludeGuardId._id) || excludeGuardId;
  const rawUserId = (excludeUserId && excludeUserId._id) || excludeUserId;
  const guardExclude = rawGuardId ? { _id: { $ne: rawGuardId } } : {};
  const userExclude = rawUserId ? { _id: { $ne: rawUserId } } : {};

  const [dupGuard, dupUser, dupClient] = await Promise.all([
    findExistingByPhone(Guard, phoneInfo, guardExclude),
    findExistingByPhone(User, phoneInfo, userExclude),
    findExistingByPhone(Client, phoneInfo, rawUserId ? { userId: { $ne: rawUserId } } : {})
  ]);

  if (dupGuard || dupUser || dupClient) {
    const err = new Error('Phone number is already registered');
    err.statusCode = 409;
    throw err;
  }
};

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
  if (s.includes('evening') || s.includes('14:00 - 22:00')) {
    return { shift: 'evening', shiftDisplay: shift.trim() || 'Evening Shift (14:00 - 22:00)' };
  }
  if (s.includes('night') || s.includes('18:00 - 06:00') || s.includes('22:00 - 06:00')) {
    return { shift: 'night', shiftDisplay: shift.trim() || 'Night Shift (18:00 - 06:00)' };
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
    const userDoc = await User.findById(userId);
    if (userDoc && (userDoc.role === 'guard' || userDoc.role === 'admin')) {
      const defaultGate = await Gate.findOne({ gateCode: 'GATE-A' });
      guard = await Guard.create({
        userId: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        phone: userDoc.phone || '+91 98240 55667',
        badgeNumber: 'PP-SEC-101',
        assignedGate: defaultGate ? defaultGate._id : null,
        assignedGateName: defaultGate ? defaultGate.name : 'Gate A - North Terminal',
        assignedGateCode: 'GATE-A',
        status: 'on_duty',
        shift: 'day',
        shiftDisplay: 'Day Shift (06:00 - 18:00)',
        clearanceLevel: 'Level 4 - High Security'
      });
      guard = await Guard.findById(guard._id)
        .populate('userId', 'name email role status')
        .populate('assignedGate', 'gateCode gateLetter name sector status clearanceLevel');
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

  // Resolve assigned gate if passed (defaulting to Gate A if omitted)
  let resolvedGateId = null;
  let resolvedGateName = 'Gate A - North Terminal';
  const targetGate = await resolveGateByInput(assignedGate || guardData.gate || 'GATE-A');

  if (targetGate) {
    resolvedGateId = targetGate._id;
    resolvedGateName = targetGate.name;
  }

  const { shift: normShift, shiftDisplay: normShiftDisplay } = normalizeShift(shift || shiftDisplay);
  const normStatus = normalizeGuardStatus(status);

  // Normalize & validate ID proof
  const hasIdNumber = Boolean(idProofNumber && String(idProofNumber).trim());
  const validatedIdProof = normalizeAndValidateIdProof(idProofType, idProofNumber, {
    required: hasIdNumber
  });
  const normalizedIdProofType = validatedIdProof.idProofType;

  // Phone ISD + 10-digit validation and duplicate check (when provided)
  const hasPhone = Boolean(phone && String(phone).trim());
  const phoneInfo = normalizeAndValidatePhone(phone, {
    countryCode: guardData.countryCode || '+91',
    required: hasPhone
  });
  if (phoneInfo.localNumber) {
    await ensureUniqueGuardPhone(phoneInfo);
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
      phone: phoneInfo.formattedPhone,
      status: normStatus === 'inactive' ? 'inactive' : 'active'
    });

    // 2. Create Guard record
    const guard = await Guard.create({
      userId: createdUser._id,
      badgeNumber: assignedBadge,
      name: name.trim(),
      email: normalizedEmail,
      phone: phoneInfo.formattedPhone,
      address: (address || '').trim(),
      assignedGate: resolvedGateId,
      assignedGateName: resolvedGateName,
      shift: normShift,
      shiftDisplay: normShiftDisplay,
      status: normStatus,
      clearanceLevel: (clearanceLevel || '').trim() || 'Level 4 - High Security Maritime Access',
      idProofType: normalizedIdProofType,
      idProofNumber: validatedIdProof.idProofNumber,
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
 * Validate and synchronize guard email update across Guard and linked User collections.
 */
const syncGuardEmail = async (guard, nextEmailRaw, fallbackUserId = null) => {
  if (nextEmailRaw === undefined) return;
  const normalizedEmail = String(nextEmailRaw || '').trim().toLowerCase();
  if (!normalizedEmail) {
    const err = new Error('Email address is required');
    err.statusCode = 400;
    throw err;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    const err = new Error('Please enter a valid email address');
    err.statusCode = 400;
    throw err;
  }
  if (normalizedEmail === guard.email) return;

  const targetUserId = (guard.userId && (guard.userId._id || guard.userId)) || fallbackUserId;
  const [dupUser, dupGuard] = await Promise.all([
    User.findOne({ email: normalizedEmail }),
    Guard.findOne({ email: normalizedEmail, _id: { $ne: guard._id } })
  ]);

  if ((dupUser && (!targetUserId || String(dupUser._id) !== String(targetUserId))) || dupGuard) {
    const err = new Error(`Email '${normalizedEmail}' is already taken`);
    err.statusCode = 409;
    throw err;
  }

  guard.email = normalizedEmail;
  if (targetUserId) {
    await User.findByIdAndUpdate(targetUserId, { email: normalizedEmail });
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
    const hasPhone = Boolean(updateData.phone && String(updateData.phone).trim());
    const phoneInfo = normalizeAndValidatePhone(updateData.phone, {
      countryCode: updateData.countryCode || '+91',
      required: hasPhone
    });
    if (phoneInfo.localNumber) {
      await ensureUniqueGuardPhone(phoneInfo, guard._id, guard.userId, guard.phone);
    }
    guard.phone = phoneInfo.formattedPhone;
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

  await syncGuardEmail(guard, updateData.email);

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

  // Handle gate assignment directly within updateGuard
  if (updateData.assignedGate !== undefined || updateData.gate !== undefined) {
    const targetGateInput = updateData.assignedGate !== undefined ? updateData.assignedGate : updateData.gate;
    await applyGateAssignment(guard, targetGateInput);
  }

  await guard.save();
  return await getGuardById(guard._id);
};

/**
 * Update authenticated Guard's own profile (name, email, phone, address, ID proof, shift, and gate station)
 */
const updateGuardProfile = async (userId, userEmail, updateData) => {
  const guard = await getGuardByUserId(userId, userEmail);

  if (updateData.name !== undefined) {
    const trimmedName = String(updateData.name || '').trim();
    if (!trimmedName) {
      const err = new Error('Guard name is required');
      err.statusCode = 400;
      throw err;
    }
    guard.name = trimmedName;
    await User.findByIdAndUpdate(userId, { name: guard.name });
  }

  await syncGuardEmail(guard, updateData.email, userId);

  if (updateData.phone !== undefined) {
    const hasPhone = Boolean(updateData.phone && String(updateData.phone).trim());
    const phoneInfo = normalizeAndValidatePhone(updateData.phone, {
      countryCode: updateData.countryCode || '+91',
      required: hasPhone
    });
    if (phoneInfo.localNumber) {
      await ensureUniqueGuardPhone(phoneInfo, guard._id, userId, guard.phone);
    }
    guard.phone = phoneInfo.formattedPhone;
    await User.findByIdAndUpdate(userId, { phone: guard.phone });
  }

  if (updateData.address !== undefined) {
    guard.address = String(updateData.address || '').trim();
  }

  if (updateData.shift || updateData.shiftDisplay) {
    const { shift: normShift, shiftDisplay: normShiftDisplay } = normalizeShift(
      updateData.shift || updateData.shiftDisplay
    );
    guard.shift = normShift;
    guard.shiftDisplay = normShiftDisplay;
  }

  if (updateData.assignedGate !== undefined || updateData.gate !== undefined) {
    const targetGateInput = updateData.assignedGate !== undefined ? updateData.assignedGate : updateData.gate;
    await applyGateAssignment(guard, targetGateInput);
  }

  if (updateData.idProofType !== undefined || updateData.idProofNumber !== undefined) {
    const nextType = updateData.idProofType || guard.idProofType;
    const nextNumber = updateData.idProofNumber !== undefined ? updateData.idProofNumber : guard.idProofNumber;
    const hasNumber = Boolean(nextNumber && String(nextNumber).trim());
    const validated = normalizeAndValidateIdProof(nextType, nextNumber, { required: hasNumber });
    guard.idProofType = validated.idProofType;
    guard.idProofNumber = validated.idProofNumber;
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
  if (!gateIdentifier || gateIdentifier === 'unassign' || gateIdentifier === 'null' || gateIdentifier === 'Unassigned Gate' || gateIdentifier === 'Unassigned') {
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
    const letterMatch = String(gateIdentifier).match(/[A-D]/i);
    if (letterMatch) {
      targetGate = await Gate.findOne({ gateLetter: letterMatch[0].toUpperCase() });
    }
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
