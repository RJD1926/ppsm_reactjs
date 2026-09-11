const mongoose = require('mongoose');
const Gate = require('../models/Gate');
const Guard = require('../models/Guard');

/**
 * Helper to determine if a string is a valid MongoDB ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

/**
 * Get all gates with filtering, search, and pagination
 */
const getAllGates = async (queryParams = {}) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    status = '',
    sector = '',
    sort = 'gateLetter'
  } = queryParams;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const filter = {};

  if (status && ['open', 'closed', 'maintenance', 'restricted'].includes(status.toLowerCase())) {
    filter.status = status.toLowerCase();
  }

  if (sector && sector.trim()) {
    filter.sector = { $regex: sector.trim(), $options: 'i' };
  }

  if (search && search.trim()) {
    const searchRegex = { $regex: search.trim(), $options: 'i' };
    filter.$or = [
      { name: searchRegex },
      { gateCode: searchRegex },
      { gateLetter: searchRegex },
      { sector: searchRegex }
    ];
  }

  const [total, gates] = await Promise.all([
    Gate.countDocuments(filter),
    Gate.find(filter)
      .populate('assignedGuard', 'badgeNumber name phone email shift status clearanceLevel')
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit)
  ]);

  const totalPages = Math.ceil(total / parsedLimit) || 1;

  return {
    gates,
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
 * Get single gate by MongoDB ObjectId OR custom gateCode (e.g. GATE-A)
 */
const getGateById = async (id) => {
  if (!id) {
    const err = new Error('Gate ID is required');
    err.statusCode = 400;
    throw err;
  }

  let gate = null;

  if (isValidObjectId(id)) {
    gate = await Gate.findById(id).populate(
      'assignedGuard',
      'badgeNumber name phone email shift status clearanceLevel'
    );
  }

  if (!gate) {
    gate = await Gate.findOne({ gateCode: id.trim().toUpperCase() }).populate(
      'assignedGuard',
      'badgeNumber name phone email shift status clearanceLevel'
    );
  }

  if (!gate) {
    const err = new Error(`Gate not found for identifier '${id}'`);
    err.statusCode = 404;
    throw err;
  }

  return gate;
};

/**
 * Create a new Gate
 */
const createGate = async (gateData) => {
  const {
    gateCode,
    gateLetter,
    name,
    sector,
    status,
    clearanceLevel,
    trafficCount
  } = gateData;

  if (!gateCode || !gateCode.trim()) {
    const err = new Error('Gate code is required (e.g. GATE-A)');
    err.statusCode = 400;
    throw err;
  }

  if (!gateLetter || !gateLetter.trim()) {
    const err = new Error('Gate letter is required (e.g. A, B, C, D)');
    err.statusCode = 400;
    throw err;
  }

  if (!name || !name.trim()) {
    const err = new Error('Gate name is required (e.g. Gate A - North Terminal)');
    err.statusCode = 400;
    throw err;
  }

  const normalizedGateCode = gateCode.trim().toUpperCase();

  // Check unique gateCode
  const existingGate = await Gate.findOne({ gateCode: normalizedGateCode });
  if (existingGate) {
    const err = new Error(`Gate with code '${normalizedGateCode}' already exists`);
    err.statusCode = 409;
    throw err;
  }

  let gateStatus = 'open';
  if (status && ['open', 'closed', 'maintenance', 'restricted'].includes(status.toLowerCase())) {
    gateStatus = status.toLowerCase();
  }

  const gate = await Gate.create({
    gateCode: normalizedGateCode,
    gateLetter: gateLetter.trim().toUpperCase(),
    name: name.trim(),
    sector: (sector || '').trim() || 'Main Terminal',
    status: gateStatus,
    clearanceLevel: (clearanceLevel || '').trim() || 'Level 4 - High Security',
    trafficCount: typeof trafficCount === 'number' ? Math.max(0, trafficCount) : 0
  });

  return gate;
};

/**
 * Update Gate
 */
const updateGate = async (id, updateData) => {
  const gate = await getGateById(id);

  if (updateData.name && updateData.name.trim()) {
    gate.name = updateData.name.trim();
  }

  if (updateData.gateLetter && updateData.gateLetter.trim()) {
    gate.gateLetter = updateData.gateLetter.trim().toUpperCase();
  }

  if (updateData.sector !== undefined) {
    gate.sector = updateData.sector.trim();
  }

  if (updateData.clearanceLevel !== undefined) {
    gate.clearanceLevel = updateData.clearanceLevel.trim();
  }

  if (updateData.trafficCount !== undefined) {
    gate.trafficCount = Math.max(0, parseInt(updateData.trafficCount, 10) || 0);
  }

  if (updateData.status && ['open', 'closed', 'maintenance', 'restricted'].includes(updateData.status.toLowerCase())) {
    gate.status = updateData.status.toLowerCase();
  }

  if (updateData.gateCode && updateData.gateCode.trim()) {
    const newCode = updateData.gateCode.trim().toUpperCase();
    if (newCode !== gate.gateCode) {
      const duplicate = await Gate.findOne({ gateCode: newCode });
      if (duplicate) {
        const err = new Error(`Gate code '${newCode}' is already in use`);
        err.statusCode = 409;
        throw err;
      }
      gate.gateCode = newCode;
    }
  }

  await gate.save();
  return gate;
};

/**
 * Update Gate Status
 */
const updateGateStatus = async (id, status) => {
  if (!status || !['open', 'closed', 'maintenance', 'restricted'].includes(status.toLowerCase())) {
    const err = new Error("Invalid status. Allowed statuses: 'open', 'closed', 'maintenance', 'restricted'");
    err.statusCode = 400;
    throw err;
  }

  const gate = await getGateById(id);
  gate.status = status.toLowerCase();
  await gate.save();

  return gate;
};

/**
 * Delete Gate (Admin only)
 */
const deleteGate = async (id) => {
  const gate = await getGateById(id);

  // Unassign linked guard if any
  if (gate.assignedGuard) {
    await Guard.findByIdAndUpdate(gate.assignedGuard, {
      assignedGate: null,
      assignedGateName: 'Unassigned'
    });
  }

  await Gate.findByIdAndDelete(gate._id);

  return {
    success: true,
    message: `Gate '${gate.name}' (${gate.gateCode}) deleted successfully`,
    deleted: true,
    gateCode: gate.gateCode
  };
};

module.exports = {
  getAllGates,
  getGateById,
  createGate,
  updateGate,
  updateGateStatus,
  deleteGate
};
