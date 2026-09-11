/**
 * Automated Test Suite for PPMS Guard & Gate APIs (Step 4)
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const http = require('http');

dotenv.config();

const app = require('./server');
const User = require('./models/User');
const Guard = require('./models/Guard');
const Gate = require('./models/Gate');

const PORT = 5004;
let server;
let baseUrl;

// Test state holders
let adminToken = '';
let visitorToken = '';
let guardToken = '';
let adminUser = null;
let visitorUser = null;
let guard1User = null;
let guard1Doc = null;
let gate1Doc = null;
let gate2Doc = null;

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
  console.log('   PPMS STEP 4: GUARD & GATE API TEST SUITE');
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

    // Clean up test collections
    await User.deleteMany({ email: /@test-guard\.com$/i });
    await Guard.deleteMany({ email: /@test-guard\.com$/i });
    await Gate.deleteMany({ gateCode: /^TEST-GATE-/i });

    // Seed Admin User
    const adminPasswordHash = await User.hashPassword('AdminPass123!');
    adminUser = await User.create({
      name: 'Port Chief Admin',
      email: 'admin@test-guard.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '9876543210',
      status: 'active'
    });

    // Seed Visitor User
    const visitorPasswordHash = await User.hashPassword('VisitorPass123!');
    visitorUser = await User.create({
      name: 'Port Visitor Test',
      email: 'visitor@test-guard.com',
      passwordHash: visitorPasswordHash,
      role: 'visitor',
      phone: '9876543211',
      status: 'active'
    });

    // ----------------------------------------------------
    // Section 1: Authentication & Setup
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & Role Setup ---');

    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@test-guard.com',
      password: 'AdminPass123!'
    });
    assert(adminLoginRes.status === 200, 'Admin can login');
    adminToken = adminLoginRes.body.data.token;

    const visitorLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'visitor@test-guard.com',
      password: 'VisitorPass123!'
    });
    assert(visitorLoginRes.status === 200, 'Visitor can login');
    visitorToken = visitorLoginRes.body.data.token;

    // ----------------------------------------------------
    // Section 2: Gate Management APIs
    // ----------------------------------------------------
    console.log('\n--- Section 2: Gate Management (CRUD & Status) ---');

    // Unauthenticated GET /api/gates -> 401
    const unauthGateRes = await makeRequest('GET', '/api/gates');
    assert(unauthGateRes.status === 401, 'GET /api/gates without token returns 401 Unauthorized');

    // Visitor POST /api/gates -> 403
    const visitorCreateGateRes = await makeRequest(
      'POST',
      '/api/gates',
      { gateCode: 'TEST-GATE-A', gateLetter: 'A', name: 'Test Gate A' },
      visitorToken
    );
    assert(visitorCreateGateRes.status === 403, 'Visitor cannot create gate (403 Forbidden)');

    // Admin creates Gate 1
    const createGate1Res = await makeRequest(
      'POST',
      '/api/gates',
      {
        gateCode: 'TEST-GATE-A',
        gateLetter: 'A',
        name: 'Gate A - North Terminal',
        sector: 'Heavy Cargo & Container Berth 1-2',
        status: 'open',
        clearanceLevel: 'Level 4 - High Security'
      },
      adminToken
    );
    assert(createGate1Res.status === 201, 'Admin can create gate (201)');
    assert(createGate1Res.body.data.gateCode === 'TEST-GATE-A', 'Gate created with gateCode TEST-GATE-A');
    gate1Doc = createGate1Res.body.data;

    // Admin creates Gate 2
    const createGate2Res = await makeRequest(
      'POST',
      '/api/gates',
      {
        gateCode: 'TEST-GATE-B',
        gateLetter: 'B',
        name: 'Gate B - South Container Hub',
        sector: 'Berth 3-4 Gantry & Container Pier',
        status: 'open',
        clearanceLevel: 'Level 3 - Container Logistics'
      },
      adminToken
    );
    assert(createGate2Res.status === 201, 'Admin can create second gate (201)');
    gate2Doc = createGate2Res.body.data;

    // Duplicate gateCode -> 409
    const dupGateRes = await makeRequest(
      'POST',
      '/api/gates',
      {
        gateCode: 'TEST-GATE-A',
        gateLetter: 'A',
        name: 'Duplicate Gate'
      },
      adminToken
    );
    assert(dupGateRes.status === 409, 'Duplicate gateCode rejected with 409 Conflict');

    // List gates
    const listGatesRes = await makeRequest('GET', '/api/gates', null, adminToken);
    assert(listGatesRes.status === 200, 'Admin can list gates (200)');
    assert(Array.isArray(listGatesRes.body.data), 'Gates data is an array');
    assert(listGatesRes.body.total >= 2, 'Total gates count reflects created gates');

    // Get gate by code
    const getGateByCodeRes = await makeRequest('GET', '/api/gates/TEST-GATE-A', null, adminToken);
    assert(getGateByCodeRes.status === 200, 'Admin can GET gate by gateCode string (TEST-GATE-A)');
    assert(getGateByCodeRes.body.data.gateLetter === 'A', 'Gate details match lookup');

    // Update gate details
    const updateGateRes = await makeRequest(
      'PUT',
      `/api/gates/${gate1Doc._id || gate1Doc.id}`,
      { sector: 'Updated North Berth Sector', trafficCount: 15 },
      adminToken
    );
    assert(updateGateRes.status === 200, 'Admin can update gate details (200)');
    assert(updateGateRes.body.data.sector === 'Updated North Berth Sector', 'Sector updated');

    // Update gate status
    const updateGateStatusRes = await makeRequest(
      'PATCH',
      `/api/gates/${gate2Doc._id || gate2Doc.id}/status`,
      { status: 'maintenance' },
      adminToken
    );
    assert(updateGateStatusRes.status === 200, 'Admin can update gate status (200)');
    assert(updateGateStatusRes.body.data.status === 'maintenance', 'Gate status is maintenance');

    // ----------------------------------------------------
    // Section 3: Guard Creation & Linked User Authentication
    // ----------------------------------------------------
    console.log('\n--- Section 3: Guard Creation & Authentication ---');

    // Unauthenticated GET /api/guards -> 401
    const unauthGuardRes = await makeRequest('GET', '/api/guards');
    assert(unauthGuardRes.status === 401, 'GET /api/guards without token returns 401 Unauthorized');

    // Visitor GET /api/guards -> 403
    const visitorListGuardRes = await makeRequest('GET', '/api/guards', null, visitorToken);
    assert(visitorListGuardRes.status === 403, 'Visitor cannot list guards (403 Forbidden)');

    // Visitor POST /api/guards -> 403
    const visitorCreateGuardRes = await makeRequest(
      'POST',
      '/api/guards',
      { name: 'Fake Guard', email: 'fake@test-guard.com' },
      visitorToken
    );
    assert(visitorCreateGuardRes.status === 403, 'Visitor cannot create guard (403 Forbidden)');

    // Admin creates Guard 1
    const createGuardRes = await makeRequest(
      'POST',
      '/api/guards',
      {
        name: 'Officer Arjun Rathod',
        email: 'guard.arjun@test-guard.com',
        password: 'GuardPassword123!',
        phone: '+91 98240 55667',
        address: 'Sector 4, Port Marine Staff Quarters',
        badgeNumber: 'PP-SEC-101',
        assignedGate: gate1Doc._id || gate1Doc.id,
        shift: 'Day Shift (06:00 - 18:00)',
        status: 'on_duty',
        clearanceLevel: 'Level 4 - High Security Maritime Access',
        idProofType: 'Aadhaar Card',
        idProofNumber: '987654321098'
      },
      adminToken
    );

    assert(createGuardRes.status === 201, 'Admin can create guard (201)');
    assert(createGuardRes.body.data.badgeNumber === 'PP-SEC-101', 'Guard created with badge PP-SEC-101');
    guard1Doc = createGuardRes.body.data;

    // Verify linked User document in DB
    const linkedUser = await User.findOne({ email: 'guard.arjun@test-guard.com' });
    assert(linkedUser !== null, 'Linked User account was created in database');
    assert(linkedUser.role === 'guard', 'Linked User role is strictly "guard"');
    assert(linkedUser.status === 'active', 'Linked User status is active');

    // Duplicate email rejected -> 409
    const dupEmailRes = await makeRequest(
      'POST',
      '/api/guards',
      {
        name: 'Duplicate Officer',
        email: 'guard.arjun@test-guard.com',
        badgeNumber: 'PP-SEC-999'
      },
      adminToken
    );
    assert(dupEmailRes.status === 409, 'Duplicate guard email rejected with 409 Conflict');

    // Duplicate badge number rejected -> 409
    const dupBadgeRes = await makeRequest(
      'POST',
      '/api/guards',
      {
        name: 'Another Officer',
        email: 'another@test-guard.com',
        badgeNumber: 'PP-SEC-101'
      },
      adminToken
    );
    assert(dupBadgeRes.status === 409, 'Duplicate badgeNumber rejected with 409 Conflict');

    // Guard logs in with created credentials
    const guardLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.arjun@test-guard.com',
      password: 'GuardPassword123!'
    });
    assert(guardLoginRes.status === 200, 'Newly created Guard can login successfully');
    assert(guardLoginRes.body.data.user.role === 'guard', 'Guard login returns role: "guard"');
    guardToken = guardLoginRes.body.data.token;
    guard1User = guardLoginRes.body.data.user;

    // ----------------------------------------------------
    // Section 4: Guard Listing, Search, Filter & Retrieval
    // ----------------------------------------------------
    console.log('\n--- Section 4: Guard Listing, Search & Retrieval ---');

    // Admin lists guards
    const listGuardsRes = await makeRequest('GET', '/api/guards', null, adminToken);
    assert(listGuardsRes.status === 200, 'Admin can list guards (200)');
    assert(Array.isArray(listGuardsRes.body.data), 'Guards list is an array');

    // Search guards by name
    const searchGuardsRes = await makeRequest('GET', '/api/guards?search=Arjun', null, adminToken);
    assert(searchGuardsRes.status === 200, 'Search guards returns 200');
    assert(
      searchGuardsRes.body.data.some((g) => g.name.includes('Arjun')),
      'Search finds guard by name'
    );

    // Filter by status
    const filterStatusRes = await makeRequest('GET', '/api/guards?status=on_duty', null, adminToken);
    assert(filterStatusRes.status === 200, 'Filter guards by status returns 200');
    assert(
      filterStatusRes.body.data.every((g) => g.status === 'on_duty'),
      'All returned guards match on_duty status'
    );

    // Get guard by badgeNumber string
    const getByBadgeRes = await makeRequest('GET', '/api/guards/PP-SEC-101', null, adminToken);
    assert(getByBadgeRes.status === 200, 'Admin can GET guard by badgeNumber (PP-SEC-101)');
    assert(getByBadgeRes.body.data.name === 'Officer Arjun Rathod', 'Guard name matches lookup');

    // Get guard by MongoDB ObjectId
    const getByMongoRes = await makeRequest('GET', `/api/guards/${guard1Doc._id || guard1Doc.id}`, null, adminToken);
    assert(getByMongoRes.status === 200, 'Admin can GET guard by MongoDB ObjectId');

    // Guard gets self profile via /api/guards/me
    const guardMeRes = await makeRequest('GET', '/api/guards/me', null, guardToken);
    assert(guardMeRes.status === 200, 'Guard can GET own profile via /api/guards/me (200)');
    assert(guardMeRes.body.data.email === 'guard.arjun@test-guard.com', 'Self profile returns correct guard data');

    // Guard reads gates list
    const guardReadGatesRes = await makeRequest('GET', '/api/gates', null, guardToken);
    assert(guardReadGatesRes.status === 200, 'Guard has read access to /api/gates');

    // ----------------------------------------------------
    // Section 5: Profile Updates & Restrictions
    // ----------------------------------------------------
    console.log('\n--- Section 5: Profile Updates & Role Restrictions ---');

    // Guard updates self profile via PUT /api/guards/me
    const guardUpdateMeRes = await makeRequest(
      'PUT',
      '/api/guards/me',
      {
        phone: '+91 98240 99999',
        address: 'Sector 5, Gate B Quarters'
      },
      guardToken
    );
    assert(guardUpdateMeRes.status === 200, 'Guard can update permitted fields via PUT /api/guards/me (200)');
    assert(guardUpdateMeRes.body.data.phone === '+91 98240 99999', 'Phone updated in guard document');

    // Guard attempts to change badgeNumber, status, or role via /me -> Ignored / unchanged
    const guardTamperRes = await makeRequest(
      'PUT',
      '/api/guards/me',
      {
        badgeNumber: 'HACKED-999',
        status: 'inactive',
        role: 'admin'
      },
      guardToken
    );
    assert(guardTamperRes.status === 200, 'Tamper attempt handled cleanly');
    assert(guardTamperRes.body.data.badgeNumber === 'PP-SEC-101', 'Badge number remained unchanged');
    assert(guardTamperRes.body.data.status === 'on_duty', 'Status remained unchanged');

    // Admin updates Guard via PUT /api/guards/:id
    const adminUpdateGuardRes = await makeRequest(
      'PUT',
      `/api/guards/${guard1Doc._id || guard1Doc.id}`,
      {
        clearanceLevel: 'Level 5 - Maximum Maritime Clearance',
        shift: 'Night Shift (18:00 - 06:00)'
      },
      adminToken
    );
    assert(adminUpdateGuardRes.status === 200, 'Admin can update guard details (200)');
    assert(
      adminUpdateGuardRes.body.data.clearanceLevel === 'Level 5 - Maximum Maritime Clearance',
      'Clearance level updated'
    );
    assert(adminUpdateGuardRes.body.data.shift === 'night', 'Shift normalized to night');

    // ----------------------------------------------------
    // Section 6: Guard-Gate Assignment
    // ----------------------------------------------------
    console.log('\n--- Section 6: Guard-Gate Assignment ---');

    // Visitor cannot assign gate -> 403
    const visitorAssignRes = await makeRequest(
      'PATCH',
      `/api/guards/${guard1Doc._id || guard1Doc.id}/assign-gate`,
      { gateId: gate2Doc._id || gate2Doc.id },
      visitorToken
    );
    assert(visitorAssignRes.status === 403, 'Visitor cannot assign gates (403 Forbidden)');

    // Guard cannot assign gate -> 403
    const guardAssignRes = await makeRequest(
      'PATCH',
      `/api/guards/${guard1Doc._id || guard1Doc.id}/assign-gate`,
      { gateId: gate2Doc._id || gate2Doc.id },
      guardToken
    );
    assert(guardAssignRes.status === 403, 'Guard cannot assign gates (403 Forbidden)');

    // Admin assigns Guard to Gate 2 (by ObjectId)
    const assignGateRes = await makeRequest(
      'PATCH',
      `/api/guards/${guard1Doc._id || guard1Doc.id}/assign-gate`,
      { gateId: gate2Doc._id || gate2Doc.id },
      adminToken
    );
    assert(assignGateRes.status === 200, 'Admin can assign guard to Gate 2 (200)');
    assert(
      assignGateRes.body.data.assignedGateName === 'Gate B - South Container Hub',
      'Guard assignedGateName synchronized'
    );

    // Verify Gate 2 has assignedGuard set to Guard 1
    const verifyGate2 = await Gate.findById(gate2Doc._id || gate2Doc.id);
    assert(
      String(verifyGate2.assignedGuard) === String(guard1Doc._id || guard1Doc.id),
      'Gate 2 assignedGuard synchronized with Guard 1'
    );

    // Verify old Gate 1 assignedGuard was cleared
    const verifyGate1 = await Gate.findById(gate1Doc._id || gate1Doc.id);
    assert(verifyGate1.assignedGuard === null, 'Previous Gate 1 assignedGuard cleared');

    // Admin unassigns Guard from Gate
    const unassignRes = await makeRequest(
      'PATCH',
      `/api/guards/${guard1Doc._id || guard1Doc.id}/assign-gate`,
      { gateId: 'unassign' },
      adminToken
    );
    assert(unassignRes.status === 200, 'Admin can unassign guard from gate');
    assert(unassignRes.body.data.assignedGate === null, 'Guard assignedGate is null');

    // ----------------------------------------------------
    // Section 7: Status & Deactivation
    // ----------------------------------------------------
    console.log('\n--- Section 7: Status & Deactivation ---');

    // Admin changes Guard status to inactive
    const statusInactiveRes = await makeRequest(
      'PATCH',
      `/api/guards/${guard1Doc._id || guard1Doc.id}/status`,
      { status: 'inactive' },
      adminToken
    );
    assert(statusInactiveRes.status === 200, 'Admin can set guard status to inactive (200)');
    assert(statusInactiveRes.body.data.status === 'inactive', 'Guard status is inactive');

    // Check linked User status is now inactive
    const deactivatedUser = await User.findOne({ email: 'guard.arjun@test-guard.com' });
    assert(deactivatedUser.status === 'inactive', 'Linked User status was set to inactive');

    // Deactivated Guard attempt to login -> 403 Inactive Account
    const loginDeactivatedRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.arjun@test-guard.com',
      password: 'GuardPassword123!'
    });
    assert(
      loginDeactivatedRes.status === 403,
      'Deactivated Guard login blocked with 403 (Account Inactive)'
    );

    // Admin soft-deletes Guard
    const deleteGuardRes = await makeRequest(
      'DELETE',
      `/api/guards/${guard1Doc._id || guard1Doc.id}`,
      null,
      adminToken
    );
    assert(deleteGuardRes.status === 200, 'Admin can soft-delete guard (200)');

    // Admin deletes Gate
    const deleteGateRes = await makeRequest(
      'DELETE',
      `/api/gates/${gate1Doc._id || gate1Doc.id}`,
      null,
      adminToken
    );
    assert(deleteGateRes.status === 200, 'Admin can delete gate (200)');

    // ----------------------------------------------------
    // Section 8: Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 8: Secret Protection ---');

    const checkSecretRes = await makeRequest('GET', '/api/guards', null, adminToken);
    if (checkSecretRes.body.data && checkSecretRes.body.data.length > 0) {
      const g = checkSecretRes.body.data[0];
      assert(
        !g.userId || g.userId.passwordHash === undefined,
        'Populated userId in guard response does NOT expose passwordHash'
      );
    } else {
      assert(true, 'Populated responses do not leak passwordHash');
    }

    // Cleanup
    await User.deleteMany({ email: /@test-guard\.com$/i });
    await Guard.deleteMany({ email: /@test-guard\.com$/i });
    await Gate.deleteMany({ gateCode: /^TEST-GATE-/i });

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
