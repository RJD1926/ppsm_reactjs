const User = require('../models/User');
const Client = require('../models/Client');
const generateToken = require('../utils/generateToken');

/**
 * Register a new user (public registration allows only 'visitor' role)
 */
const registerUser = async (registrationData) => {
  const {
    name,
    email,
    password,
    phone,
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

  // Check for duplicate email in User model
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const err = new Error('Email is already registered');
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
    phone: (phone || '').trim(),
    status: 'active'
  });

  // Auto-provision Client document for visitor
  let clientProfile = null;
  if (assignedRole === 'visitor') {
    try {
      let desiredClientId = (visitorId || clientId || '').trim().toUpperCase();
      if (!desiredClientId) {
        const randNum = Math.floor(100 + Math.random() * 900);
        desiredClientId = `C-${randNum}`;
      }

      // Check for duplicate clientId collision
      const existingClient = await Client.findOne({ clientId: desiredClientId });
      if (existingClient) {
        const randNum = Math.floor(1000 + Math.random() * 9000);
        desiredClientId = `C-${randNum}`;
      }

      // Normalize gender and idProofType
      let normalizedGender = 'male';
      if (gender) {
        const g = gender.toLowerCase().replace(/[\s-]/g, '_');
        if (['male', 'female', 'other', 'prefer_not_to_say'].includes(g)) {
          normalizedGender = g;
        }
      }

      let normalizedIdProofType = 'aadhaar';
      if (idProofType) {
        const idt = idProofType.toLowerCase().replace(/[\s-]/g, '_');
        if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
          normalizedIdProofType = idt;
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
        idProofType: normalizedIdProofType,
        idProofNumber: (idProofNumber || '').trim(),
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
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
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

module.exports = {
  registerUser,
  loginUser,
  getUserProfile
};
