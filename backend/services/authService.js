const User = require('../models/User');
const Client = require('../models/Client');
const Guard = require('../models/Guard');
const guardService = require('./guardService');
const generateToken = require('../utils/generateToken');
const {
  normalizeAndValidateIdProof,
  normalizeAndValidatePhone,
  findExistingByPhone,
  parseStoredPhone,
  generateNextClientId
} = require('../utils/clientValidation');

/**
 * Register a new user (public registration allows only 'visitor' role)
 */
const registerUser = async (registrationData) => {
  const {
    name,
    email,
    password,
    phone,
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
  } = registrationData;

  const normalizedEmail = (email || '').trim().toLowerCase();

  // Validate required fields
  if (!name || !name.trim()) {
    const err = new Error('Full name is required');
    err.statusCode = 400;
    throw err;
  }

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

  if (!password || password.length < 6) {
    const err = new Error('Password must be at least 6 characters long');
    err.statusCode = 400;
    throw err;
  }

  // Role security: public registration cannot create admin or guard accounts
  let assignedRole = 'visitor';
  if (role && role.toLowerCase() !== 'visitor') {
    if (['admin', 'guard'].includes(role.toLowerCase())) {
      const err = new Error('Public registration for admin or guard accounts is not permitted');
      err.statusCode = 403;
      throw err;
    }
    const err = new Error('Invalid role specified. Only visitor registration is permitted.');
    err.statusCode = 400;
    throw err;
  }

  // Validate ISD + 10-digit phone and ID proof format before creating User
  const phoneInfo = normalizeAndValidatePhone(phone, {
    countryCode: countryCode || '+91',
    required: true
  });

  let validatedIdProof = { idProofType: 'aadhaar', idProofNumber: '' };
  if (idProofType !== undefined || idProofNumber !== undefined) {
    validatedIdProof = normalizeAndValidateIdProof(idProofType, idProofNumber, { required: true });
  }

  // Check for duplicate email or duplicate phone in User & Client models
  const [existingUser, existingPhoneUser, existingPhoneClient] = await Promise.all([
    User.findOne({ email: normalizedEmail }),
    findExistingByPhone(User, phoneInfo),
    findExistingByPhone(Client, phoneInfo)
  ]);
  if (existingUser) {
    const err = new Error('Email is already registered');
    err.statusCode = 409;
    throw err;
  }
  if (existingPhoneUser || existingPhoneClient) {
    const err = new Error('Phone number is already registered');
    err.statusCode = 409;
    throw err;
  }

  // Hash password using bcryptjs
  const passwordHash = await User.hashPassword(password);

  // Create user
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: assignedRole,
    phone: phoneInfo.formattedPhone,
    status: 'active'
  });

  // Auto-provision Client document for visitor
  let clientProfile = null;
  if (assignedRole === 'visitor') {
    try {
      let desiredClientId = (visitorId || clientId || '').trim().toUpperCase();
      if (!desiredClientId || await Client.exists({ clientId: desiredClientId })) {
        desiredClientId = await generateNextClientId(Client);
      }

      // Normalize gender
      let normalizedGender = 'male';
      if (gender) {
        const g = gender.toLowerCase().replace(/[\s-]+/g, '_');
        if (['male', 'female', 'other', 'prefer_not_to_say'].includes(g)) {
          normalizedGender = g;
        }
      }

      clientProfile = await Client.create({
        userId: user._id,
        clientId: desiredClientId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        company: (company || '').trim() || 'Port Logistics Partner',
        designation: (designation || '').trim() || 'Visitor / Contractor',
        gender: normalizedGender,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        idProofType: validatedIdProof.idProofType,
        idProofNumber: validatedIdProof.idProofNumber,
        address: (address || '').trim(),
        status: 'active'
      });
    } catch (clientErr) {
      console.warn('Auto-provisioning client record noticed:', clientErr.message);
    }
  }

  const token = generateToken(user._id, user.role);

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      status: user.status,
      clientId: clientProfile ? clientProfile.clientId : undefined,
      createdAt: user.createdAt
    },
    client: clientProfile
  };
};

/**
 * Authenticate user credentials and return JWT token + user info
 */
const loginUser = async ({ email, password }) => {
  const normalizedEmail = (email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    const err = new Error('Email and password are required');
    err.statusCode = 400;
    throw err;
  }

  // Find user and explicitly select passwordHash
  let user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    // Support common guard aliases (guard, guard.arjun, arjun, etc.)
    if (['guard', 'guard.arjun', 'arjun', 'guard@portpass.port'].includes(normalizedEmail)) {
      user = await User.findOne({
        email: { $in: ['guard.arjun@portpass.port', 'guard@portpass.port'] }
      }).select('+passwordHash');
    } else if (['admin', 'administrator', 'admin@portpass.port'].includes(normalizedEmail)) {
      user = await User.findOne({ email: 'admin@portpass.port' }).select('+passwordHash');
    } else {
      // Check if input matches a guard badge number (e.g. G-1001, PP-SEC-101)
      const guardWithBadge = await Guard.findOne({ badgeNumber: new RegExp(`^${normalizedEmail}$`, 'i') });
      if (guardWithBadge && guardWithBadge.userId) {
        user = await User.findById(guardWithBadge.userId).select('+passwordHash');
      } else if (guardWithBadge && guardWithBadge.email) {
        user = await User.findOne({ email: guardWithBadge.email.toLowerCase() }).select('+passwordHash');
      }
    }
  }

  if (!user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  // Check if account is active
  if (user.status !== 'active') {
    const err = new Error('Account is inactive. Please contact administrator.');
    err.statusCode = 403;
    throw err;
  }

  // Verify password using bcryptjs
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  // Find linked Client profile if any
  const client = await Client.findOne({ userId: user._id });

  const token = generateToken(user._id, user.role);

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      status: user.status,
      clientId: client ? client.clientId : undefined,
      createdAt: user.createdAt
    }
  };
};

/**
 * Get user profile by ID
 */
const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const client = await Client.findOne({ userId: user._id });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    status: user.status,
    clientId: client ? client.clientId : undefined,
    client: client || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
};

/**
 * Register a new Guard officer assigned to a specific Gate (GATE-A .. GATE-D)
 */
const registerGuardAccount = async (guardData) => {
  const {
    name,
    email,
    password,
    phone,
    countryCode,
    badgeNumber,
    assignedGate,
    gate,
    shift,
    address,
    idProofType,
    idProofNumber
  } = guardData;

  if (!password || String(password).length < 6) {
    const err = new Error('Password must be at least 6 characters long');
    err.statusCode = 400;
    throw err;
  }

  // Require valid ISD + 10-digit phone and ID proof for self-registered guards
  normalizeAndValidatePhone(phone, {
    countryCode: countryCode || '+91',
    required: true
  });

  if (idProofType !== undefined || idProofNumber !== undefined) {
    normalizeAndValidateIdProof(idProofType, idProofNumber, { required: true });
  }

  const createdGuard = await guardService.createGuard({
    name,
    email,
    password,
    phone,
    countryCode,
    badgeNumber,
    assignedGate: assignedGate || gate || 'GATE-A',
    shift: shift || 'day',
    address,
    idProofType,
    idProofNumber,
    status: 'on_duty'
  });

  const userId = (createdGuard.userId && createdGuard.userId._id) || createdGuard.userId;
  const token = generateToken(userId, 'guard');

  return {
    token,
    user: {
      id: userId,
      name: createdGuard.name,
      email: createdGuard.email,
      role: 'guard',
      phone: createdGuard.phone,
      status: 'active',
      badgeNumber: createdGuard.badgeNumber,
      assignedGate: createdGuard.assignedGateName,
      createdAt: createdGuard.createdAt
    },
    guard: createdGuard
  };
};

/**
 * Update authenticated user's own basic profile (Admin, Guard, or Visitor)
 */
const updateUserProfile = async (userId, updateData = {}) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const syncFields = {};

  if (updateData.name !== undefined) {
    const trimmedName = String(updateData.name || '').trim();
    if (!trimmedName) {
      const err = new Error('Full name is required');
      err.statusCode = 400;
      throw err;
    }
    user.name = trimmedName;
    syncFields.name = trimmedName;
  }

  if (updateData.phone !== undefined) {
    const hasPhone = Boolean(updateData.phone && String(updateData.phone).trim());
    if (!hasPhone) {
      if (user.role !== 'admin') {
        const err = new Error('Phone number is required');
        err.statusCode = 400;
        throw err;
      }
      user.phone = '';
      syncFields.phone = '';
    } else {
      const phoneInfo = normalizeAndValidatePhone(updateData.phone, {
        countryCode: updateData.countryCode || '+91',
        required: true
      });
      const currentParsed = parseStoredPhone(user.phone);
      const phoneChanged =
        currentParsed.countryCode !== phoneInfo.countryCode ||
        currentParsed.localNumber !== phoneInfo.localNumber;

      if (phoneChanged) {
        const [dupUser, dupClient, dupGuard] = await Promise.all([
          findExistingByPhone(User, phoneInfo, { _id: { $ne: user._id } }),
          findExistingByPhone(Client, phoneInfo, { userId: { $ne: user._id } }),
          findExistingByPhone(Guard, phoneInfo, { userId: { $ne: user._id } })
        ]);
        if (dupUser || dupClient || dupGuard) {
          const err = new Error('Phone number is already registered');
          err.statusCode = 409;
          throw err;
        }
      }

      user.phone = phoneInfo.formattedPhone;
      syncFields.phone = phoneInfo.formattedPhone;
    }
  }

  await user.save();

  if (Object.keys(syncFields).length > 0) {
    if (user.role === 'visitor') {
      await Client.updateMany({ userId: user._id }, { $set: syncFields });
    } else if (user.role === 'guard') {
      await Guard.updateMany({ userId: user._id }, { $set: syncFields });
    }
  }

  return await getUserProfile(user._id);
};

module.exports = {
  registerUser,
  registerGuardAccount,
  loginUser,
  getUserProfile,
  updateUserProfile
};
