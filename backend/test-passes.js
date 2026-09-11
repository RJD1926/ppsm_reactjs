/**
 * Automated Test Suite for PPMS Pass Management API (Step 5)
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const http = require('http');

dotenv.config();

const app = require('./server');
const User = require('./models/User');
const Client = require('./models/Client');
const Guard = require('./models/Guard');
const Gate = require('./models/Gate');
const Pass = require('./models/Pass');

const PORT = 5005;
let server;
let baseUrl;

// Tokens and test state
let adminToken = '';
let visitor1Token = '';
let visitor2Token = '';
let guardToken = '';

let adminUser = null;
let visitor1User = null;
let visitor2User = null;
let visitor1Client = null;
let visitor2Client = null;
let guardUser = null;
let testGate1 = null;
let testGate2 = null;

let visitor1PassDoc = null;
let visitor2PassDoc = null;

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
  console.log('   PPMS STEP 5: PASS MANAGEMENT API TEST SUITE');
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
    await User.deleteMany({ email: /@test-pass\.com$/i });
    await Client.deleteMany({ email: /@test-pass\.com$/i });
    await Guard.deleteMany({ email: /@test-pass\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-PASS-TEST-/i });
    await Pass.deleteMany({ email: /@test-pass\.com$/i });

    // Seed Admin User
    const adminPasswordHash = await User.hashPassword('AdminPass123!');
    adminUser = await User.create({
      name: 'Port Pass Admin',
      email: 'admin@test-pass.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '9876543210',
      status: 'active'
    });

    // Seed Gates
    testGate1 = await Gate.create({
      gateCode: 'GATE-PASS-TEST-A',
      gateLetter: 'A',
      name: 'Gate A - North Terminal',
      sector: 'Heavy Cargo & Berth 1',
      status: 'open'
    });

    testGate2 = await Gate.create({
      gateCode: 'GATE-PASS-TEST-B',
      gateLetter: 'B',
      name: 'Gate B - South Container Hub',
      sector: 'Container Pier 3-4',
      status: 'open'
    });

    // ----------------------------------------------------
    // Section 1: Authentication & User/Client Setup
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & User Setup ---');

    // Admin login
    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@test-pass.com',
      password: 'AdminPass123!'
    });
    assert(adminLoginRes.status === 200, 'Admin can login');
    adminToken = adminLoginRes.body.data.token;

    // Visitor 1 Registration
    const visitor1RegRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Vikram Merchant',
      email: 'vikram@test-pass.com',
      password: 'Password123!',
      phone: '9123456789',
      role: 'visitor',
      company: 'Maersk Logistics India',
      designation: 'Cargo Surveyor',
      idProofType: 'Aadhaar',
      idProofNumber: '9988-7766-5544'
    });
    assert(visitor1RegRes.status === 201, 'Visitor 1 registered (201)');
    visitor1Token = visitor1RegRes.body.data.token;
    visitor1User = visitor1RegRes.body.data.user;
    visitor1Client = await Client.findOne({ email: 'vikram@test-pass.com' });

    // Visitor 2 Registration
    const visitor2RegRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Priya Container Agent',
      email: 'priya@test-pass.com',
      password: 'Password123!',
      phone: '9123456788',
      role: 'visitor',
      company: 'Evergreen Marine Corp',
      designation: 'Berth Inspector'
    });
    assert(visitor2RegRes.status === 201, 'Visitor 2 registered (201)');
    visitor2Token = visitor2RegRes.body.data.token;
    visitor2User = visitor2RegRes.body.data.user;
    visitor2Client = await Client.findOne({ email: 'priya@test-pass.com' });

    // Create Guard User & Profile
    const guardPasswordHash = await User.hashPassword('GuardPass123!');
    guardUser = await User.create({
      name: 'Officer Rajesh Guard',
      email: 'guard@test-pass.com',
      passwordHash: guardPasswordHash,
      role: 'guard',
      phone: '9888877777',
      status: 'active'
    });
    await Guard.create({
      userId: guardUser._id,
      badgeNumber: 'PP-SEC-PASS1',
      name: 'Officer Rajesh Guard',
      email: 'guard@test-pass.com',
      phone: '9888877777',
      assignedGate: testGate1._id,
      assignedGateName: testGate1.name,
      status: 'on_duty'
    });

    const guardLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard@test-pass.com',
      password: 'GuardPass123!'
    });
    assert(guardLoginRes.status === 200, 'Guard can login');
    guardToken = guardLoginRes.body.data.token;

    // ----------------------------------------------------
    // Section 2: Pass Creation & Security Rules
    // ----------------------------------------------------
    console.log('\n--- Section 2: Pass Creation & Security Rules ---');

    // Unauthenticated POST /api/passes -> 401
    const unauthCreateRes = await makeRequest('POST', '/api/passes', {
      purpose: 'Unauthenticated cargo check'
    });
    assert(unauthCreateRes.status === 401, 'Unauthenticated visitor cannot create pass (401)');

    // Missing purpose -> 400
    const missingPurposeRes = await makeRequest(
      'POST',
      '/api/passes',
      { destination: 'Berth 1' },
      visitor1Token
    );
    assert(missingPurposeRes.status === 400, 'Missing purpose rejected with 400 Bad Request');

    // Invalid Gate -> 400
    const invalidGateRes = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Inspection',
        gate: 'NON_EXISTENT_GATE_999'
      },
      visitor1Token
    );
    assert(invalidGateRes.status === 400, 'Invalid gate rejected with 400 Bad Request');

    // Invalid dates (validUntil < validFrom) -> 400
    const invalidDateRes = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Vessel Audit',
        validFrom: '2026-09-15T10:00:00.000Z',
        validUntil: '2026-09-10T10:00:00.000Z'
      },
      visitor1Token
    );
    assert(invalidDateRes.status === 400, 'Contradictory dates (validUntil < validFrom) rejected (400)');

    // Visitor 1 creates valid pass (with forged status & forged client to test security)
    const createPass1Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Container Hydraulic System Inspection',
        destination: 'Berth 2 - Cold Chain Bay',
        duration: '1 Day',
        vehicleNumber: 'MH-04-AZ-9988',
        passType: 'Contractor',
        gate: testGate1._id,
        // Forged fields:
        status: 'approved',
        client: visitor2Client._id,
        user: visitor2User._id,
        visitCount: 99
      },
      visitor1Token
    );

    assert(createPass1Res.status === 201, 'Visitor 1 can create valid pass (201)');
    assert(createPass1Res.body.data.passNumber.startsWith('PP-'), 'Pass number generated server-side');
    assert(createPass1Res.body.data.status === 'pending', 'Server enforces initial status as pending');
    assert(
      String(createPass1Res.body.data.user._id || createPass1Res.body.data.user) ===
        String(visitor1User.id),
      'Pass is securely bound to authenticated Visitor 1 user, ignoring forged userId'
    );
    assert(
      createPass1Res.body.data.visitorName === 'Vikram Merchant',
      'Pass visitorName derived from authenticated visitor profile'
    );
    assert(
      createPass1Res.body.data.company === 'Maersk Logistics India',
      'Pass company snapshot derived from authenticated profile'
    );
    assert(
      createPass1Res.body.data.qrCodeData === createPass1Res.body.data.passNumber,
      'qrCodeData initialized with canonical passNumber'
    );
    visitor1PassDoc = createPass1Res.body.data;

    // Visitor 2 creates valid pass
    const createPass2Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Vessel Master Superstructure Audit',
        destination: 'Berth 4 - Heavy Container Yard',
        duration: '3 Days',
        vehicleNumber: 'GJ-06-CD-1234',
        passType: 'Cargo Crew',
        gate: testGate2._id
      },
      visitor2Token
    );
    assert(createPass2Res.status === 201, 'Visitor 2 can create valid pass (201)');
    assert(createPass2Res.body.data.visitorName === 'Priya Container Agent', 'Visitor 2 name bound correctly');
    visitor2PassDoc = createPass2Res.body.data;

    // ----------------------------------------------------
    // Section 3: Pass Retrieval & Access Controls
    // ----------------------------------------------------
    console.log('\n--- Section 3: Pass Retrieval & Ownership Isolation ---');

    // Visitor 1 gets own passes via GET /api/passes/my
    const visitor1MyPassesRes = await makeRequest('GET', '/api/passes/my', null, visitor1Token);
    assert(visitor1MyPassesRes.status === 200, 'Visitor 1 can list own passes via /api/passes/my (200)');
    assert(
      visitor1MyPassesRes.body.data.some((p) => p.passNumber === visitor1PassDoc.passNumber),
      'Visitor 1 list contains Pass 1'
    );
    assert(
      !visitor1MyPassesRes.body.data.some((p) => p.passNumber === visitor2PassDoc.passNumber),
      'Visitor 1 list does NOT leak Visitor 2 passes'
    );

    // Visitor 1 gets own pass by MongoDB ID
    const getOwnPassMongoRes = await makeRequest(
      'GET',
      `/api/passes/${visitor1PassDoc._id || visitor1PassDoc.id}`,
      null,
      visitor1Token
    );
    assert(getOwnPassMongoRes.status === 200, 'Visitor 1 can GET own pass by MongoDB ObjectId');

    // Visitor 1 gets own pass by passNumber string (e.g. PP-2026-XXXX)
    const getOwnPassNumRes = await makeRequest(
      'GET',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      null,
      visitor1Token
    );
    assert(getOwnPassNumRes.status === 200, 'Visitor 1 can GET own pass by passNumber code');

    // Visitor 1 attempts to view Visitor 2 pass -> 403 Forbidden
    const getOtherPassRes = await makeRequest(
      'GET',
      `/api/passes/${visitor2PassDoc.passNumber}`,
      null,
      visitor1Token
    );
    assert(getOtherPassRes.status === 403, 'Visitor 1 CANNOT view Visitor 2 pass (403 Forbidden)');

    // Admin lists all passes via GET /api/passes
    const adminListPassesRes = await makeRequest('GET', '/api/passes', null, adminToken);
    assert(adminListPassesRes.status === 200, 'Admin can list all passes (200)');
    assert(adminListPassesRes.body.total >= 2, 'Admin list includes passes from all visitors');

    // Admin searches passes
    const searchPassRes = await makeRequest('GET', '/api/passes?search=Hydraulic', null, adminToken);
    assert(searchPassRes.status === 200, 'Search query returns 200');
    assert(
      searchPassRes.body.data.some((p) => p.purpose.includes('Hydraulic')),
      'Search finds pass by purpose keyword'
    );

    // Admin filters passes by status
    const filterStatusRes = await makeRequest('GET', '/api/passes?status=pending', null, adminToken);
    assert(filterStatusRes.status === 200, 'Status filter returns 200');
    assert(
      filterStatusRes.body.data.every((p) => p.status === 'pending'),
      'All returned passes match status: pending'
    );

    // Guard lists passes (read-only for gate terminal)
    const guardListPassesRes = await makeRequest('GET', '/api/passes', null, guardToken);
    assert(guardListPassesRes.status === 200, 'Guard has read access to GET /api/passes (200)');

    // Guard retrieves single pass by passNumber
    const guardGetPassRes = await makeRequest(
      'GET',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      null,
      guardToken
    );
    assert(guardGetPassRes.status === 200, 'Guard can retrieve pass by passNumber (200)');

    // ----------------------------------------------------
    // Section 4: Pass Updates & Lifecycle Permissions
    // ----------------------------------------------------
    console.log('\n--- Section 4: Pass Updates & Lifecycle Restrictions ---');

    // Visitor 1 updates own pending pass
    const visitorUpdatePassRes = await makeRequest(
      'PUT',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      {
        purpose: 'Updated Hydraulic Crane Calibration & Safety Check',
        duration: '3 Days',
        vehicleNumber: 'MH-04-AZ-7777'
      },
      visitor1Token
    );
    assert(visitorUpdatePassRes.status === 200, 'Visitor can update own pending pass (200)');
    assert(
      visitorUpdatePassRes.body.data.purpose === 'Updated Hydraulic Crane Calibration & Safety Check',
      'Purpose updated successfully'
    );
    assert(
      visitorUpdatePassRes.body.data.vehicleNumber === 'MH-04-AZ-7777',
      'Vehicle number updated'
    );

    // Visitor 1 attempts to tamper with protected fields (status, passNumber, etc.)
    const tamperRes = await makeRequest(
      'PUT',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      {
        status: 'approved',
        passNumber: 'PP-HACKED-9999'
      },
      visitor1Token
    );
    assert(tamperRes.status === 200, 'Tamper request processed safely');
    assert(tamperRes.body.data.status === 'pending', 'Status remained pending');
    assert(tamperRes.body.data.passNumber === visitor1PassDoc.passNumber, 'Pass number remained unchanged');

    // Visitor 1 attempts to update Visitor 2's pass -> 403 Forbidden
    const visitorTamperOtherRes = await makeRequest(
      'PUT',
      `/api/passes/${visitor2PassDoc.passNumber}`,
      { purpose: 'Hacked Purpose' },
      visitor1Token
    );
    assert(visitorTamperOtherRes.status === 403, 'Visitor CANNOT update another user pass (403 Forbidden)');

    // Admin updates pass details
    const adminUpdatePassRes = await makeRequest(
      'PUT',
      `/api/passes/${visitor2PassDoc.passNumber}`,
      {
        destination: 'Berth 6 - Liquid Bulk Pier'
      },
      adminToken
    );
    assert(adminUpdatePassRes.status === 200, 'Admin can update pass details (200)');
    assert(
      adminUpdatePassRes.body.data.destination === 'Berth 6 - Liquid Bulk Pier',
      'Admin edit persisted'
    );

    // ----------------------------------------------------
    // Section 5: Pass Cancellation
    // ----------------------------------------------------
    console.log('\n--- Section 5: Pass Cancellation ---');

    // Visitor 1 attempts to cancel Visitor 2 pass -> 403 Forbidden
    const visitorCancelOtherRes = await makeRequest(
      'PATCH',
      `/api/passes/${visitor2PassDoc.passNumber}/cancel`,
      { reason: 'Malicious cancel' },
      visitor1Token
    );
    assert(visitorCancelOtherRes.status === 403, 'Visitor CANNOT cancel another user pass (403 Forbidden)');

    // Visitor 1 cancels own pending pass
    const cancelPass1Res = await makeRequest(
      'PATCH',
      `/api/passes/${visitor1PassDoc.passNumber}/cancel`,
      { reason: 'Trip rescheduled by client' },
      visitor1Token
    );
    assert(cancelPass1Res.status === 200, 'Visitor 1 can cancel own pass (200)');
    assert(cancelPass1Res.body.data.status === 'cancelled', 'Pass status changed to cancelled');

    // Verify cancelled pass is preserved in DB (soft cancellation)
    const cancelledDbDoc = await Pass.findOne({ passNumber: visitor1PassDoc.passNumber });
    assert(
      cancelledDbDoc !== null && cancelledDbDoc.status === 'cancelled',
      'Cancelled pass record is preserved in database'
    );

    // Attempting to cancel already cancelled pass -> 400 Bad Request
    const repeatCancelRes = await makeRequest(
      'PATCH',
      `/api/passes/${visitor1PassDoc.passNumber}/cancel`,
      { reason: 'Repeat cancel' },
      visitor1Token
    );
    assert(repeatCancelRes.status === 400, 'Cancelling an already cancelled pass returns 400 Bad Request');

    // Visitor attempting to edit a cancelled pass -> 400 Bad Request
    const editCancelledRes = await makeRequest(
      'PUT',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      { purpose: 'Trying to edit cancelled pass' },
      visitor1Token
    );
    assert(
      editCancelledRes.status === 400,
      'Editing a non-pending (cancelled) pass returns 400 Bad Request'
    );

    // Admin cancels Pass 2
    const adminCancelRes = await makeRequest(
      'PATCH',
      `/api/passes/${visitor2PassDoc.passNumber}/cancel`,
      { reason: 'Port weather alert closure' },
      adminToken
    );
    assert(adminCancelRes.status === 200, 'Admin can cancel pass (200)');
    assert(adminCancelRes.body.data.status === 'cancelled', 'Pass 2 cancelled by Admin');

    // ----------------------------------------------------
    // Section 6: Security & Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 6: Security & Secret Protection ---');

    const passCheckSecretRes = await makeRequest(
      'GET',
      `/api/passes/${visitor1PassDoc.passNumber}`,
      null,
      adminToken
    );
    const populatedPassUser = passCheckSecretRes.body.data.user;
    assert(
      !populatedPassUser || populatedPassUser.passwordHash === undefined,
      'Populated user in pass response does NOT expose passwordHash'
    );

    // Cleanup
    await User.deleteMany({ email: /@test-pass\.com$/i });
    await Client.deleteMany({ email: /@test-pass\.com$/i });
    await Guard.deleteMany({ email: /@test-pass\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-PASS-TEST-/i });
    await Pass.deleteMany({ email: /@test-pass\.com$/i });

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
