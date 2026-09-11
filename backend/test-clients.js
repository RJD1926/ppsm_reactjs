/**
 * Automated Test Suite for PPMS Client / Visitor API (Step 3)
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const http = require('http');

dotenv.config();

const app = require('./server');
const User = require('./models/User');
const Client = require('./models/Client');

const PORT = 5003;
let server;
let baseUrl;

// Test state holders
let adminToken = '';
let visitor1Token = '';
let visitor2Token = '';
let adminUser = null;
let visitor1User = null;
let visitor2User = null;
let createdClientId = '';
let createdClientMongoId = '';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

const assert = (condition, testName, details = '') => {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${testName} ${details ? '- ' + details : ''}`);
  }
};

// Helper for HTTP requests
const makeRequest = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(
      url,
      {
        method,
        headers
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => {
          rawData += chunk;
        });
        res.on('end', () => {
          let parsedData = null;
          try {
            parsedData = JSON.parse(rawData);
          } catch (e) {
            parsedData = rawData;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: parsedData
          });
        });
      }
    );

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('\n======================================================');
  console.log('   PPMS STEP 3: CLIENT / VISITOR API TEST SUITE');
  console.log('======================================================\n');

  try {
    // 1. Start server on test port
    await new Promise((resolve) => {
      server = app.listen(PORT, () => {
        baseUrl = `http://localhost:${PORT}`;
        console.log(`Test server running on ${baseUrl}`);
        resolve();
      });
    });

    // Clean up test data
    await User.deleteMany({ email: /@test-client\.com$/i });
    await Client.deleteMany({ email: /@test-client\.com$/i });
    await Client.deleteMany({ email: /@sample-client\.com$/i });

    // Seed Admin User
    const adminPasswordHash = await User.hashPassword('AdminPass123!');
    adminUser = await User.create({
      name: 'Port Test Admin',
      email: 'admin@test-client.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '9876543210',
      status: 'active'
    });

    // ----------------------------------------------------
    // Section 1: Authentication & Setup
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & Auto-Provisioning ---');

    // Admin Login
    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@test-client.com',
      password: 'AdminPass123!'
    });
    assert(adminLoginRes.status === 200, 'Admin can login');
    adminToken = adminLoginRes.body.data.token;

    // Visitor 1 Registration (Tests auto-creation of Client record)
    const visitor1RegRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Alice Visitor',
      email: 'alice@test-client.com',
      password: 'Password123!',
      phone: '9123456780',
      role: 'visitor',
      visitorId: 'PPV-ALICE-1',
      company: 'Evergreen Logistics',
      designation: 'Cargo Inspector',
      gender: 'Female',
      idProofType: 'Passport',
      idProofNumber: 'P-987654',
      address: 'Berth Road 12, Harbor Zone'
    });

    assert(visitor1RegRes.status === 201, 'Visitor 1 registered successfully (201)');
    visitor1Token = visitor1RegRes.body.data.token;
    visitor1User = visitor1RegRes.body.data.user;

    // Check that auto-provisioned Client document exists in DB
    const autoClientAlice = await Client.findOne({ email: 'alice@test-client.com' });
    assert(
      autoClientAlice !== null && autoClientAlice.clientId === 'PPV-ALICE-1',
      'Client profile auto-created on visitor registration with PPV-ALICE-1'
    );
    assert(
      autoClientAlice.company === 'Evergreen Logistics' && autoClientAlice.gender === 'female',
      'Auto-created Client profile normalized company and gender correctly'
    );

    // Visitor 2 Registration
    const visitor2RegRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Bob Contractor',
      email: 'bob@test-client.com',
      password: 'Password123!',
      phone: '9123456781',
      role: 'visitor',
      visitorId: 'PPV-BOB-2',
      company: 'Maersk Operations'
    });
    assert(visitor2RegRes.status === 201, 'Visitor 2 registered successfully (201)');
    visitor2Token = visitor2RegRes.body.data.token;
    visitor2User = visitor2RegRes.body.data.user;

    // ----------------------------------------------------
    // Section 2: Security & Authorization Access Controls
    // ----------------------------------------------------
    console.log('\n--- Section 2: Security & Authorization Access Controls ---');

    // GET /api/clients without token -> 401
    const noTokenRes = await makeRequest('GET', '/api/clients');
    assert(noTokenRes.status === 401, 'GET /api/clients without token returns 401 Unauthorized');

    // GET /api/clients with visitor token -> 403 Forbidden
    const visitorListRes = await makeRequest('GET', '/api/clients', null, visitor1Token);
    assert(visitorListRes.status === 403, 'GET /api/clients with visitor token returns 403 Forbidden');

    // POST /api/clients with visitor token -> 403 Forbidden
    const visitorCreateRes = await makeRequest(
      'POST',
      '/api/clients',
      { name: 'Unauthorized Create', email: 'unauth@test-client.com' },
      visitor1Token
    );
    assert(visitorCreateRes.status === 403, 'POST /api/clients with visitor token returns 403 Forbidden');

    // ----------------------------------------------------
    // Section 3: Admin Client Management (POST, GET, Search)
    // ----------------------------------------------------
    console.log('\n--- Section 3: Admin Client Creation & Listing ---');

    // Admin creates a new client
    const createClientRes = await makeRequest(
      'POST',
      '/api/clients',
      {
        clientId: 'C-777',
        name: 'Carlos Logistics Rep',
        email: 'carlos@sample-client.com',
        company: 'MSC Mediterranean Shipping',
        phone: '9888877770',
        designation: 'Port Operations Lead',
        gender: 'Male',
        idProofType: 'Aadhaar',
        idProofNumber: '1234-5678-9012',
        address: 'Dock 4, Terminal Gate',
        status: 'active'
      },
      adminToken
    );

    assert(createClientRes.status === 201, 'Admin can create new client (201)');
    assert(createClientRes.body.data.clientId === 'C-777', 'Client created with correct clientId C-777');
    createdClientId = createClientRes.body.data.clientId;
    createdClientMongoId = createClientRes.body.data._id || createClientRes.body.data.id;

    // Admin attempts to create duplicate clientId -> 409
    const duplicateRes = await makeRequest(
      'POST',
      '/api/clients',
      {
        clientId: 'C-777',
        name: 'Duplicate Rep',
        email: 'dup@sample-client.com'
      },
      adminToken
    );
    assert(duplicateRes.status === 409, 'Creating client with duplicate clientId returns 409 Conflict');

    // Admin gets all clients
    const adminListRes = await makeRequest('GET', '/api/clients', null, adminToken);
    assert(adminListRes.status === 200, 'Admin can list all clients (200)');
    assert(adminListRes.body.success === true, 'Response contains success: true');
    assert(Array.isArray(adminListRes.body.data), 'Response data is an array');
    assert(adminListRes.body.total >= 3, 'Response total count reflects created clients');

    // Search functionality
    const searchRes = await makeRequest('GET', '/api/clients?search=MSC', null, adminToken);
    assert(searchRes.status === 200, 'Search query returns 200');
    assert(
      searchRes.body.data.some((c) => c.company === 'MSC Mediterranean Shipping'),
      'Search finds client by company name'
    );

    // Filter by status
    const statusFilterRes = await makeRequest('GET', '/api/clients?status=active', null, adminToken);
    assert(statusFilterRes.status === 200, 'Status filter returns 200');
    assert(
      statusFilterRes.body.data.every((c) => c.status === 'active'),
      'All returned clients match status: active'
    );

    // ----------------------------------------------------
    // Section 4: Single Client Retrieval & Self Profile (/me)
    // ----------------------------------------------------
    console.log('\n--- Section 4: Single Client Retrieval & Self Profile ---');

    // Visitor 1 gets self profile via /api/clients/me
    const visitor1MeRes = await makeRequest('GET', '/api/clients/me', null, visitor1Token);
    assert(visitor1MeRes.status === 200, 'Visitor 1 can GET /api/clients/me (200)');
    assert(
      visitor1MeRes.body.data.email === 'alice@test-client.com',
      'Self profile returns correct visitor details'
    );

    // Admin gets client by custom clientId string (e.g. C-777)
    const getByClientIdRes = await makeRequest('GET', `/api/clients/${createdClientId}`, null, adminToken);
    assert(getByClientIdRes.status === 200, 'Admin can GET client by custom clientId string (e.g. C-777)');
    assert(getByClientIdRes.body.data.name === 'Carlos Logistics Rep', 'Client name matches lookup');

    // Admin gets client by MongoDB ObjectId
    const getByMongoIdRes = await makeRequest('GET', `/api/clients/${createdClientMongoId}`, null, adminToken);
    assert(getByMongoIdRes.status === 200, 'Admin can GET client by MongoDB ObjectId');

    // Visitor 1 gets their own client by ID
    const visitorGetOwnRes = await makeRequest('GET', `/api/clients/${autoClientAlice._id}`, null, visitor1Token);
    assert(visitorGetOwnRes.status === 200, 'Visitor 1 can GET their own client profile by ID');

    // Visitor 1 attempts to GET Visitor 2 profile -> 403 Forbidden
    const bobClient = await Client.findOne({ email: 'bob@test-client.com' });
    const visitorGetOtherRes = await makeRequest('GET', `/api/clients/${bobClient._id}`, null, visitor1Token);
    assert(visitorGetOtherRes.status === 403, 'Visitor 1 CANNOT view Visitor 2 profile (403 Forbidden)');

    // Non-existent client -> 404
    const notFoundRes = await makeRequest('GET', '/api/clients/NONEXISTENT999', null, adminToken);
    assert(notFoundRes.status === 404, 'Lookup of non-existent client ID returns 404 Not Found');

    // ----------------------------------------------------
    // Section 5: Profile Updates & Role Restrictions
    // ----------------------------------------------------
    console.log('\n--- Section 5: Profile Updates & Restrictions ---');

    // Visitor updates self profile via PUT /api/clients/me
    const visitorUpdateMeRes = await makeRequest(
      'PUT',
      '/api/clients/me',
      {
        company: 'Evergreen Global Logistics Ltd',
        designation: 'Senior Maritime Surveyor',
        phone: '9998887776'
      },
      visitor1Token
    );
    assert(visitorUpdateMeRes.status === 200, 'Visitor can update self profile via PUT /api/clients/me (200)');
    assert(
      visitorUpdateMeRes.body.data.company === 'Evergreen Global Logistics Ltd',
      'Updated company persisted'
    );
    assert(
      visitorUpdateMeRes.body.data.designation === 'Senior Maritime Surveyor',
      'Updated designation persisted'
    );

    // Visitor attempts to update another visitor's profile -> 403
    const visitorUpdateOtherRes = await makeRequest(
      'PUT',
      `/api/clients/${bobClient._id}`,
      { name: 'Hacked Name' },
      visitor1Token
    );
    assert(visitorUpdateOtherRes.status === 403, 'Visitor CANNOT update another client profile (403 Forbidden)');

    // Admin updates client by ID
    const adminUpdateRes = await makeRequest(
      'PUT',
      `/api/clients/${createdClientMongoId}`,
      {
        designation: 'Director of Harbor Logistics',
        company: 'MSC Line Global'
      },
      adminToken
    );
    assert(adminUpdateRes.status === 200, 'Admin can update client by ID (200)');
    assert(
      adminUpdateRes.body.data.designation === 'Director of Harbor Logistics',
      'Admin edit persisted'
    );

    // ----------------------------------------------------
    // Section 6: Status & Soft-Delete Operations
    // ----------------------------------------------------
    console.log('\n--- Section 6: Status & Deactivation Operations ---');

    // Visitor attempts to change status -> 403
    const visitorStatusRes = await makeRequest(
      'PATCH',
      `/api/clients/${createdClientMongoId}/status`,
      { status: 'inactive' },
      visitor1Token
    );
    assert(visitorStatusRes.status === 403, 'Visitor cannot update client status (403 Forbidden)');

    // Admin updates status to inactive
    const adminStatusRes = await makeRequest(
      'PATCH',
      `/api/clients/${createdClientMongoId}/status`,
      { status: 'inactive' },
      adminToken
    );
    assert(adminStatusRes.status === 200, 'Admin can PATCH client status to inactive (200)');
    assert(adminStatusRes.body.data.status === 'inactive', 'Client status is now inactive');

    // Rejects invalid status value -> 400
    const invalidStatusRes = await makeRequest(
      'PATCH',
      `/api/clients/${createdClientMongoId}/status`,
      { status: 'banned_forever' },
      adminToken
    );
    assert(invalidStatusRes.status === 400, 'Invalid status returns 400 Bad Request');

    // Admin soft-deletes client via DELETE /api/clients/:id
    const deleteRes = await makeRequest('DELETE', `/api/clients/${createdClientMongoId}`, null, adminToken);
    assert(deleteRes.status === 200, 'Admin can soft-delete client via DELETE /api/clients/:id (200)');
    
    // Verify document is preserved in database with status 'inactive'
    const deactivatedDoc = await Client.findById(createdClientMongoId);
    assert(
      deactivatedDoc !== null && deactivatedDoc.status === 'inactive',
      'Soft-deleted client is preserved in database with status inactive'
    );

    // ----------------------------------------------------
    // Section 7: Clean Password Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 7: Security & Secret Protection ---');

    const checkSecretRes = await makeRequest('GET', `/api/clients/${autoClientAlice._id}`, null, adminToken);
    const populatedUser = checkSecretRes.body.data.userId;
    assert(
      !populatedUser || populatedUser.passwordHash === undefined,
      'Populated userId does NOT expose passwordHash'
    );

    // Final Cleanup
    await User.deleteMany({ email: /@test-client\.com$/i });
    await Client.deleteMany({ email: /@test-client\.com$/i });
    await Client.deleteMany({ email: /@sample-client\.com$/i });

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, 'Test execution completed without unhandled runtime exception', error.message);
  } finally {
    if (server) {
      server.close();
    }
  }

  console.log('\n======================================================');
  console.log(`TEST SUMMARY: ${passedTests}/${totalTests} tests passed (${failedTests} failures)`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runTests();
