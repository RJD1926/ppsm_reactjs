const mongoose = require('mongoose');
const Client = require('../models/Client');
const User = require('../models/User');

/**
 * Helper to determine if a string is a valid MongoDB ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

/**
 * Get all clients with filtering, search, sorting, and pagination (Admin only)
 */
const getAllClients = async (queryParams = {}) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    status = '',
    company = '',
    sort = '-createdAt'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  // Build query filter
  const filter = {};

  if (status && ['active', 'inactive'].includes(status.toLowerCase())) {
    filter.status = status.toLowerCase();
  }

  if (company && company.trim()) {
    filter.company = { $regex: company.trim(), $options: 'i' };
  }

  if (search && search.trim()) {
    const searchRegex = { $regex: search.trim(), $options: 'i' };
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { clientId: searchRegex },
      { company: searchRegex },
      { phone: searchRegex },
      { designation: searchRegex },
      { idProofNumber: searchRegex }
    ];
  }

  const [total, clients] = await Promise.all([
    Client.countDocuments(filter),
    Client.find(filter)
      .populate('userId', 'name email role status')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    clients,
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
 * Get single client by MongoDB ObjectId OR custom clientId (e.g. C-101, PPV-101)
 */
const getClientById = async (id, requestingUser = null) => {
  if (!id) {
    const err = new Error('Client ID is required');
    err.statusCode = 400;
    throw err;
  }

  let client = null;

  if (isValidObjectId(id)) {
    client = await Client.findById(id).populate('userId', 'name email role status');
  }

  if (!client) {
    // Try custom alphanumeric clientId lookup
    client = await Client.findOne({ clientId: id.trim().toUpperCase() }).populate(
      'userId',
      'name email role status'
    );
  }

  if (!client) {
    const err = new Error(`Client profile not found for identifier '${id}'`);
    err.statusCode = 404;
    throw err;
  }

  // Authorization check: if user is not admin, they must own this client profile
  if (requestingUser && requestingUser.role !== 'admin') {
    const userMatches =
      client.userId &&
      client.userId._id &&
      client.userId._id.toString() === requestingUser._id.toString();

    const emailMatches =
      client.email &&
      requestingUser.email &&
      client.email.toLowerCase() === requestingUser.email.toLowerCase();

    if (!userMatches && !emailMatches) {
      const err = new Error('Access denied. You can only view your own client profile.');
      err.statusCode = 403;
      throw err;
    }
  }

  return client;
};

/**
 * Get client profile for the authenticated user (visitor)
 */
const getClientByUserId = async (userId, userEmail = null) => {
  let client = await Client.findOne({ userId }).populate('userId', 'name email role status');

  if (!client && userEmail) {
    client = await Client.findOne({ email: userEmail.toLowerCase() }).populate(
      'userId',
      'name email role status'
    );
    // Auto-link userId if missing
    if (client && !client.userId) {
      client.userId = userId;
      await client.save();
    }
  }

  if (!client) {
    const err = new Error('Client profile not found for the authenticated user');
    err.statusCode = 404;
    throw err;
  }

  return client;
};

/**
 * Create a new Client record
 */
const createClient = async (clientData, creatorUser = null) => {
  const {
    name,
    email,
    company,
    phone,
    designation,
    gender,
    dateOfBirth,
    idProofType,
    idProofNumber,
    address,
    status,
    clientId,
    userId
  } = clientData;

  // Validation
  if (!name || !name.trim()) {
    const err = new Error('Client name is required');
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

  // Check for duplicate clientId if specified
  let assignedClientId = clientId ? clientId.trim().toUpperCase() : null;
  if (assignedClientId) {
    const existingClientById = await Client.findOne({ clientId: assignedClientId });
    if (existingClientById) {
      const err = new Error(`Client ID '${assignedClientId}' is already in use`);
      err.statusCode = 409;
      throw err;
    }
  } else {
    // Generate unique clientId: C-XXX
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      const randNum = Math.floor(100 + Math.random() * 900);
      assignedClientId = `C-${randNum}`;
      const existing = await Client.findOne({ clientId: assignedClientId });
      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }
  }

  // Check if userId is valid if passed
  let linkedUserId = null;
  if (userId) {
    if (isValidObjectId(userId)) {
      const userExists = await User.findById(userId);
      if (userExists) {
        linkedUserId = userExists._id;
      }
    }
  }

  // Gender normalization
  let normalizedGender = 'male';
  if (gender) {
    const g = gender.toLowerCase().replace(/[\s-]/g, '_');
    if (['male', 'female', 'other', 'prefer_not_to_say'].includes(g)) {
      normalizedGender = g;
    } else if (gender.toLowerCase() === 'prefer not to say') {
      normalizedGender = 'prefer_not_to_say';
    }
  }

  // ID proof type normalization
  let normalizedIdProofType = 'aadhaar';
  if (idProofType) {
    const idt = idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      normalizedIdProofType = idt;
    } else if (idProofType.toLowerCase() === 'voter id') {
      normalizedIdProofType = 'voter_id';
    } else if (idProofType.toLowerCase() === 'driving license') {
      normalizedIdProofType = 'driving_license';
    } else if (idProofType.toLowerCase() === 'pan card') {
      normalizedIdProofType = 'pan_card';
    }
  }

  // Status check
  let clientStatus = 'active';
  if (status && ['active', 'inactive'].includes(status.toLowerCase())) {
    clientStatus = status.toLowerCase();
  }

  const client = await Client.create({
    userId: linkedUserId,
    clientId: assignedClientId,
    name: name.trim(),
    email: normalizedEmail,
    company: (company || '').trim() || 'Port Logistics Partner',
    phone: (phone || '').trim(),
    designation: (designation || '').trim() || 'Visitor / Contractor',
    gender: normalizedGender,
    dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
    idProofType: normalizedIdProofType,
    idProofNumber: (idProofNumber || '').trim(),
    address: (address || '').trim(),
    status: clientStatus,
    joinedDate: clientData.joinedDate ? new Date(clientData.joinedDate) : new Date()
  });

  return client;
};

/**
 * Update client profile (by ID or clientId) with role-based field restrictions
 */
const updateClient = async (id, updateData, requestingUser) => {
  const client = await getClientById(id, requestingUser);

  const isAdmin = requestingUser && requestingUser.role === 'admin';

  // Apply updates
  if (updateData.name && updateData.name.trim()) {
    client.name = updateData.name.trim();
  }

  if (updateData.company !== undefined) {
    client.company = updateData.company.trim();
  }

  if (updateData.phone !== undefined) {
    client.phone = updateData.phone.trim();
  }

  if (updateData.designation !== undefined) {
    client.designation = updateData.designation.trim();
  }

  if (updateData.gender) {
    const g = updateData.gender.toLowerCase().replace(/[\s-]/g, '_');
    if (['male', 'female', 'other', 'prefer_not_to_say'].includes(g)) {
      client.gender = g;
    }
  }

  if (updateData.dateOfBirth !== undefined) {
    client.dateOfBirth = updateData.dateOfBirth ? new Date(updateData.dateOfBirth) : null;
  }

  if (updateData.idProofType) {
    const idt = updateData.idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      client.idProofType = idt;
    }
  }

  if (updateData.idProofNumber !== undefined) {
    client.idProofNumber = updateData.idProofNumber.trim();
  }

  if (updateData.address !== undefined) {
    client.address = updateData.address.trim();
  }

  // Admin-only fields
  if (isAdmin) {
    if (updateData.email && updateData.email.trim()) {
      const normalizedEmail = updateData.email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        const err = new Error('Please provide a valid email address');
        err.statusCode = 400;
        throw err;
      }
      client.email = normalizedEmail;
    }

    if (updateData.status && ['active', 'inactive'].includes(updateData.status.toLowerCase())) {
      client.status = updateData.status.toLowerCase();
    }

    if (updateData.clientId && updateData.clientId.trim()) {
      const newClientId = updateData.clientId.trim().toUpperCase();
      if (newClientId !== client.clientId) {
        const duplicate = await Client.findOne({ clientId: newClientId });
        if (duplicate) {
          const err = new Error(`Client ID '${newClientId}' is already assigned`);
          err.statusCode = 409;
          throw err;
        }
        client.clientId = newClientId;
      }
    }

    if (updateData.userId !== undefined) {
      if (updateData.userId === null || updateData.userId === '') {
        client.userId = null;
      } else if (isValidObjectId(updateData.userId)) {
        client.userId = updateData.userId;
      }
    }
  }

  await client.save();
  return client;
};

/**
 * Update authenticated user's own profile (visitor updating self)
 */
const updateClientProfile = async (userId, userEmail, updateData) => {
  let client = await Client.findOne({ userId });

  if (!client && userEmail) {
    client = await Client.findOne({ email: userEmail.toLowerCase() });
    if (client) {
      client.userId = userId;
    }
  }

  if (!client) {
    // If no client record exists yet for this registered user, auto-create one
    const user = await User.findById(userId);
    client = await Client.create({
      userId,
      name: (user && user.name) || updateData.name || 'Visitor',
      email: (user && user.email) || userEmail,
      phone: (user && user.phone) || updateData.phone || '',
      company: updateData.company || 'Port Logistics Partner',
      designation: updateData.designation || 'Visitor / Contractor',
      gender: updateData.gender || 'male',
      dateOfBirth: updateData.dateOfBirth ? new Date(updateData.dateOfBirth) : null,
      idProofType: updateData.idProofType || 'aadhaar',
      idProofNumber: updateData.idProofNumber || '',
      address: updateData.address || '',
      status: 'active'
    });
    return client;
  }

  // Update allowed fields
  if (updateData.name && updateData.name.trim()) {
    client.name = updateData.name.trim();
  }
  if (updateData.phone !== undefined) {
    client.phone = updateData.phone.trim();
  }
  if (updateData.company !== undefined) {
    client.company = updateData.company.trim();
  }
  if (updateData.designation !== undefined) {
    client.designation = updateData.designation.trim();
  }
  if (updateData.gender) {
    const g = updateData.gender.toLowerCase().replace(/[\s-]/g, '_');
    if (['male', 'female', 'other', 'prefer_not_to_say'].includes(g)) {
      client.gender = g;
    }
  }
  if (updateData.dateOfBirth !== undefined) {
    client.dateOfBirth = updateData.dateOfBirth ? new Date(updateData.dateOfBirth) : null;
  }
  if (updateData.idProofType) {
    const idt = updateData.idProofType.toLowerCase().replace(/[\s-]/g, '_');
    if (['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'].includes(idt)) {
      client.idProofType = idt;
    }
  }
  if (updateData.idProofNumber !== undefined) {
    client.idProofNumber = updateData.idProofNumber.trim();
  }
  if (updateData.address !== undefined) {
    client.address = updateData.address.trim();
  }

  await client.save();
  return client;
};

/**
 * Update client status (Admin only)
 */
const updateClientStatus = async (id, status) => {
  if (!status || !['active', 'inactive'].includes(status.toLowerCase())) {
    const err = new Error("Invalid status. Allowed statuses are 'active' or 'inactive'");
    err.statusCode = 400;
    throw err;
  }

  const client = await getClientById(id);
  client.status = status.toLowerCase();
  await client.save();

  return client;
};

/**
 * Soft delete / deactivate client profile (Admin only)
 */
const deleteClient = async (id, options = {}) => {
  const client = await getClientById(id);

  if (options.permanent === true) {
    await Client.findByIdAndDelete(client._id);
    return {
      success: true,
      message: `Client profile '${client.name}' (${client.clientId}) permanently deleted`,
      deleted: true,
      clientId: client.clientId
    };
  }

  // Default: soft deactivation to preserve pass relationships & audit integrity
  client.status = 'inactive';
  await client.save();

  return {
    success: true,
    message: `Client profile '${client.name}' (${client.clientId}) deactivated successfully`,
    client
  };
};

module.exports = {
  getAllClients,
  getClientById,
  getClientByUserId,
  createClient,
  updateClient,
  updateClientProfile,
  updateClientStatus,
  deleteClient
};
