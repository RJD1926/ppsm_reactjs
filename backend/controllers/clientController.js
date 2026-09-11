const clientService = require('../services/clientService');

/**
 * @desc    Get all clients with pagination, search & status filters
 * @route   GET /api/clients
 * @access  Private/Admin
 */
const getClients = async (req, res, next) => {
  try {
    const result = await clientService.getAllClients(req.query);

    res.status(200).json({
      success: true,
      count: result.clients.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasMore,
      data: result.clients
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get authenticated visitor's own client profile
 * @route   GET /api/clients/me
 * @access  Private (Visitor / Authenticated User)
 */
const getMyClientProfile = async (req, res, next) => {
  try {
    const client = await clientService.getClientByUserId(req.user._id, req.user.email);

    res.status(200).json({
      success: true,
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Get client profile by ID or clientId (e.g. C-101, PPV-101)
 * @route   GET /api/clients/:id
 * @access  Private (Admin or Profile Owner)
 */
const getClientById = async (req, res, next) => {
  try {
    const client = await clientService.getClientById(req.params.id, req.user);

    res.status(200).json({
      success: true,
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Create a new client profile
 * @route   POST /api/clients
 * @access  Private/Admin
 */
const createClient = async (req, res, next) => {
  try {
    const client = await clientService.createClient(req.body, req.user);

    res.status(201).json({
      success: true,
      message: 'Client profile created successfully',
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update authenticated visitor's own profile
 * @route   PUT /api/clients/me
 * @access  Private (Visitor / Authenticated User)
 */
const updateMyClientProfile = async (req, res, next) => {
  try {
    const client = await clientService.updateClientProfile(
      req.user._id,
      req.user.email,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Visitor profile updated successfully',
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update client by ID or clientId
 * @route   PUT /api/clients/:id
 * @access  Private (Admin or Profile Owner)
 */
const updateClient = async (req, res, next) => {
  try {
    const client = await clientService.updateClient(req.params.id, req.body, req.user);

    res.status(200).json({
      success: true,
      message: 'Client profile updated successfully',
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Update client status (active / inactive)
 * @route   PATCH /api/clients/:id/status
 * @access  Private/Admin
 */
const updateClientStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const client = await clientService.updateClientStatus(req.params.id, status);

    res.status(200).json({
      success: true,
      message: `Client status updated to ${client.status}`,
      data: client
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

/**
 * @desc    Deactivate / Soft-delete client
 * @route   DELETE /api/clients/:id
 * @access  Private/Admin
 */
const deleteClient = async (req, res, next) => {
  try {
    const permanent = req.query.permanent === 'true';
    const result = await clientService.deleteClient(req.params.id, { permanent });

    res.status(200).json(result);
  } catch (error) {
    res.status(error.statusCode || 500);
    next(error);
  }
};

module.exports = {
  getClients,
  getMyClientProfile,
  getClientById,
  createClient,
  updateMyClientProfile,
  updateClient,
  updateClientStatus,
  deleteClient
};
