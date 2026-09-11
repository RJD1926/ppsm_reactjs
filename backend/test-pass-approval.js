/**
 * Automated Test Suite for PPMS Admin Pass Approval / Rejection Workflow (Step 6)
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

const PORT = 5006;
let server;
let baseUrl;

// Tokens and test state
let admin1Token = '';
let admin2Token = '';
let visitorToken = '';
let guardToken = '';

let admin1User = null;
let admin2User = null;
let visitorUser = null;
let visitorClient = null;
let guardUser = null;
let testGate = null;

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
  console.log('   PPMS STEP 6: ADMIN PASS APPROVAL / REJECTION TEST SUITE');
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
    await User.deleteMany({ email: /@test-approval\.com$/i });
    await Client.deleteMany({ email: /@test-approval\.com$/i });
    await Guard.deleteMany({ email: /@test-approval\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-APPROVAL-TEST-/i });
    await Pass.deleteMany({ email: /@test-approval\.com$/i });

    // Seed Admin 1 User
    const admin1PasswordHash = await User.hashPassword('Admin1Pass123!');
    admin1User = await User.create({
      name: 'Port Pass Chief Admin',
      email: 'admin1@test-approval.com',
      passwordHash: admin1PasswordHash,
      role: 'admin',
      phone: '9876543201',
      status: 'active'
    });

    // Seed Admin 2 User
    const admin2PasswordHash = await User.hashPassword('Admin2Pass123!');
    admin2User = await User.create({
      name: 'Port Pass Operations Admin',
      email: 'admin2@test-approval.com',
      passwordHash: admin2PasswordHash,
      role: 'admin',
      phone: '9876543202',
      status: 'active'
    });

    // Seed Gate
    testGate = await Gate.create({
      gateCode: 'GATE-APPROVAL-TEST-A',
      gateLetter: 'A',
      name: 'Gate A - Approval Test Terminal',
      sector: 'North Hub',
      status: 'open'
    });

    // ----------------------------------------------------
    // Section 1: Authentication & User Setup
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & Role Setup ---');

    // Admin 1 login
    const admin1LoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin1@test-approval.com',
      password: 'Admin1Pass123!'
    });
    assert(admin1LoginRes.status === 200, 'Admin 1 can login');
    admin1Token = admin1LoginRes.body.data.token;

    // Admin 2 login
    const admin2LoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin2@test-approval.com',
      password: 'Admin2Pass123!'
    });
    assert(admin2LoginRes.status === 200, 'Admin 2 can login');
    admin2Token = admin2LoginRes.body.data.token;

    // Visitor Registration
    const visitorRegRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Suresh Cargo Agent',
      email: 'suresh@test-approval.com',
      password: 'Password123!',
      phone: '9123456701',
      role: 'visitor',
      company: 'Hapag Lloyd Logistics',
      designation: 'Cargo Lead'
    });
    assert(visitorRegRes.status === 201, 'Visitor registered (201)');
    visitorToken = visitorRegRes.body.data.token;
    visitorUser = visitorRegRes.body.data.user;
    visitorClient = await Client.findOne({ email: 'suresh@test-approval.com' });

    // Guard User & Profile
    const guardPasswordHash = await User.hashPassword('GuardPass123!');
    guardUser = await User.create({
      name: 'Officer Deepak Guard',
      email: 'guard@test-approval.com',
      passwordHash: guardPasswordHash,
      role: 'guard',
      phone: '9888877701',
      status: 'active'
    });
    await Guard.create({
      userId: guardUser._id,
      badgeNumber: 'PP-SEC-APPRV1',
      name: 'Officer Deepak Guard',
      email: 'guard@test-approval.com',
      phone: '9888877701',
      assignedGate: testGate._id,
      assignedGateName: testGate.name,
      status: 'on_duty'
    });

    const guardLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard@test-approval.com',
      password: 'GuardPass123!'
    });
    assert(guardLoginRes.status === 200, 'Guard can login');
    guardToken = guardLoginRes.body.data.token;

    // ----------------------------------------------------
    // Section 2: Security & Role-Based Access Control
    // ----------------------------------------------------
    console.log('\n--- Section 2: Security & Role Access Control ---');

    // Create a pending pass for testing RBAC
    const basePassRes = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Vessel Maintenance Survey',
        destination: 'Berth 3',
        duration: '1 Day',
        gate: testGate._id
      },
      visitorToken
    );
    assert(basePassRes.status === 201, 'Initial pending pass created (201)');
    const testPass1 = basePassRes.body.data;

    // Unauthenticated POST /api/passes/:id/approve -> 401
    const unauthApproveRes = await makeRequest('POST', `/api/passes/${testPass1.passNumber}/approve`);
    assert(unauthApproveRes.status === 401, 'Unauthenticated user CANNOT approve pass (401)');

    // Unauthenticated POST /api/passes/:id/reject -> 401
    const unauthRejectRes = await makeRequest('POST', `/api/passes/${testPass1.passNumber}/reject`, {
      reason: 'No auth'
    });
    assert(unauthRejectRes.status === 401, 'Unauthenticated user CANNOT reject pass (401)');

    // Visitor POST /api/passes/:id/approve -> 403 Forbidden
    const visitorApproveRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/approve`,
      { note: 'Self approve attempt' },
      visitorToken
    );
    assert(visitorApproveRes.status === 403, 'Visitor CANNOT approve pass (403 Forbidden)');

    // Visitor POST /api/passes/:id/reject -> 403 Forbidden
    const visitorRejectRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/reject`,
      { reason: 'Self reject attempt' },
      visitorToken
    );
    assert(visitorRejectRes.status === 403, 'Visitor CANNOT reject pass (403 Forbidden)');

    // Guard POST /api/passes/:id/approve -> 403 Forbidden
    const guardApproveRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/approve`,
      { note: 'Guard approve attempt' },
      guardToken
    );
    assert(guardApproveRes.status === 403, 'Guard CANNOT approve pass (403 Forbidden)');

    // Guard POST /api/passes/:id/reject -> 403 Forbidden
    const guardRejectRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/reject`,
      { reason: 'Guard reject attempt' },
      guardToken
    );
    assert(guardRejectRes.status === 403, 'Guard CANNOT reject pass (403 Forbidden)');

    // Admin approve non-existent pass -> 404 Not Found
    const notFoundApproveRes = await makeRequest(
      'POST',
      '/api/passes/PP-9999-NOTFOUND/approve',
      {},
      admin1Token
    );
    assert(notFoundApproveRes.status === 404, 'Approving non-existent pass returns 404 Not Found');

    // Admin reject non-existent pass -> 404 Not Found
    const notFoundRejectRes = await makeRequest(
      'POST',
      '/api/passes/PP-9999-NOTFOUND/reject',
      { reason: 'Testing not found' },
      admin1Token
    );
    assert(notFoundRejectRes.status === 404, 'Rejecting non-existent pass returns 404 Not Found');

    // ----------------------------------------------------
    // Section 3: Admin Approval Workflow & State Verification
    // ----------------------------------------------------
    console.log('\n--- Section 3: Admin Approval Workflow ---');

    // Admin 1 approves Pass 1 with note and forged approvedBy in body
    const approvePass1Res = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/approve`,
      {
        authorizedByNote: 'Approved for Berth 3 high-priority survey. Valid identity docs verified.',
        // Attempt to forge approvedBy to a visitor ID
        approvedBy: visitorUser.id
      },
      admin1Token
    );

    assert(approvePass1Res.status === 200, 'Admin 1 approves pending pass (200 OK)');
    assert(approvePass1Res.body.data.status === 'approved', 'Pass status updated to approved');
    assert(
      approvePass1Res.body.data.authorizedByNote ===
        'Approved for Berth 3 high-priority survey. Valid identity docs verified.',
      'authorizedByNote persisted accurately'
    );
    assert(approvePass1Res.body.data.rejectReason === '', 'rejectReason is empty on approval');
    assert(
      String(approvePass1Res.body.data.approvedBy._id || approvePass1Res.body.data.approvedBy) ===
        String(admin1User._id),
      'approvedBy securely recorded as Admin 1, ignoring forged approvedBy payload'
    );
    assert(
      approvePass1Res.body.data.approvedBy.name === 'Port Pass Chief Admin',
      'approvedBy populated with Admin 1 user details'
    );

    // Verify in database directly
    const pass1DbDoc = await Pass.findOne({ passNumber: testPass1.passNumber });
    assert(pass1DbDoc.status === 'approved', 'Database document status is approved');
    assert(String(pass1DbDoc.approvedBy) === String(admin1User._id), 'Database approvedBy matches Admin 1 ObjectId');

    // Create Pass 2 and approve using MongoDB ObjectId
    const createPass2Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Container Refrigeration Unit Repair',
        destination: 'Reefer Yard',
        gate: testGate._id
      },
      visitorToken
    );
    assert(createPass2Res.status === 201, 'Pass 2 created (201)');
    const testPass2 = createPass2Res.body.data;

    const approvePass2ByMongoIdRes = await makeRequest(
      'POST',
      `/api/passes/${testPass2._id || testPass2.id}/approve`,
      { note: 'Approved via MongoDB ObjectId route' },
      admin2Token
    );
    assert(approvePass2ByMongoIdRes.status === 200, 'Pass 2 approved via MongoDB ObjectId route (200)');
    assert(
      String(approvePass2ByMongoIdRes.body.data.approvedBy._id || approvePass2ByMongoIdRes.body.data.approvedBy) ===
        String(admin2User._id),
      'Pass 2 approvedBy recorded as Admin 2'
    );

    // ----------------------------------------------------
    // Section 4: Admin Rejection Workflow
    // ----------------------------------------------------
    console.log('\n--- Section 4: Admin Rejection Workflow ---');

    // Create Pass 3 for rejection testing
    const createPass3Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Port Unescorted Photography',
        destination: 'Restricted Pier',
        gate: testGate._id
      },
      visitorToken
    );
    assert(createPass3Res.status === 201, 'Pass 3 created (201)');
    const testPass3 = createPass3Res.body.data;

    // Admin rejects without reason -> 400 Bad Request
    const rejectWithoutReasonRes = await makeRequest(
      'POST',
      `/api/passes/${testPass3.passNumber}/reject`,
      {},
      admin1Token
    );
    assert(rejectWithoutReasonRes.status === 400, 'Rejecting without reason rejected with 400 Bad Request');

    // Admin rejects with empty string reason -> 400 Bad Request
    const rejectWithEmptyReasonRes = await makeRequest(
      'POST',
      `/api/passes/${testPass3.passNumber}/reject`,
      { reason: '   ' },
      admin1Token
    );
    assert(rejectWithEmptyReasonRes.status === 400, 'Rejecting with blank reason rejected with 400 Bad Request');

    // Admin 2 rejects Pass 3 with valid reason
    const rejectPass3Res = await makeRequest(
      'POST',
      `/api/passes/${testPass3.passNumber}/reject`,
      {
        rejectReason: 'Commercial photography strictly prohibited in secure customs area without clearance'
      },
      admin2Token
    );
    assert(rejectPass3Res.status === 200, 'Admin 2 rejects pending pass with valid reason (200 OK)');
    assert(rejectPass3Res.body.data.status === 'rejected', 'Pass status updated to rejected');
    assert(
      rejectPass3Res.body.data.rejectReason ===
        'Commercial photography strictly prohibited in secure customs area without clearance',
      'rejectReason persisted accurately'
    );
    assert(rejectPass3Res.body.data.authorizedByNote === '', 'authorizedByNote cleared on rejection');
    assert(
      String(rejectPass3Res.body.data.approvedBy._id || rejectPass3Res.body.data.approvedBy) ===
        String(admin2User._id),
      'approvedBy records Admin 2 as decision maker on rejection'
    );

    // Verify in database
    const pass3DbDoc = await Pass.findOne({ passNumber: testPass3.passNumber });
    assert(pass3DbDoc.status === 'rejected', 'Database document status is rejected');
    assert(String(pass3DbDoc.approvedBy) === String(admin2User._id), 'Database approvedBy records Admin 2 ObjectId');

    // ----------------------------------------------------
    // Section 5: State Machine Rules & Invalid Transitions
    // ----------------------------------------------------
    console.log('\n--- Section 5: State Machine Rules & Invalid Transitions ---');

    // Attempting to approve an already approved pass -> 400 / 409
    const reApproveRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/approve`,
      { note: 'Attempting re-approval' },
      admin1Token
    );
    assert(
      reApproveRes.status === 400 || reApproveRes.status === 409,
      'Approving already approved pass fails with 400/409'
    );

    // Attempting to reject an already approved pass -> 400 / 409
    const rejectApprovedRes = await makeRequest(
      'POST',
      `/api/passes/${testPass1.passNumber}/reject`,
      { reason: 'Attempting to reject approved pass' },
      admin1Token
    );
    assert(
      rejectApprovedRes.status === 400 || rejectApprovedRes.status === 409,
      'Rejecting already approved pass fails with 400/409'
    );

    // Attempting to approve an already rejected pass -> 400 / 409
    const approveRejectedRes = await makeRequest(
      'POST',
      `/api/passes/${testPass3.passNumber}/approve`,
      { note: 'Attempting to approve rejected pass' },
      admin1Token
    );
    assert(
      approveRejectedRes.status === 400 || approveRejectedRes.status === 409,
      'Approving already rejected pass fails with 400/409'
    );

    // Attempting to reject an already rejected pass -> 400 / 409
    const reRejectRes = await makeRequest(
      'POST',
      `/api/passes/${testPass3.passNumber}/reject`,
      { reason: 'Attempting re-rejection' },
      admin1Token
    );
    assert(
      reRejectRes.status === 400 || reRejectRes.status === 409,
      'Rejecting already rejected pass fails with 400/409'
    );

    // Create Pass 4, cancel it, then test transitions
    const createPass4Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Temporary Gate Access',
        destination: 'Security Booth'
      },
      visitorToken
    );
    const testPass4 = createPass4Res.body.data;
    await makeRequest('PATCH', `/api/passes/${testPass4.passNumber}/cancel`, { reason: 'Cancelled' }, visitorToken);

    const approveCancelledRes = await makeRequest(
      'POST',
      `/api/passes/${testPass4.passNumber}/approve`,
      {},
      admin1Token
    );
    assert(
      approveCancelledRes.status === 400 || approveCancelledRes.status === 409,
      'Approving cancelled pass fails with 400/409'
    );

    const rejectCancelledRes = await makeRequest(
      'POST',
      `/api/passes/${testPass4.passNumber}/reject`,
      { reason: 'Try reject cancelled' },
      admin1Token
    );
    assert(
      rejectCancelledRes.status === 400 || rejectCancelledRes.status === 409,
      'Rejecting cancelled pass fails with 400/409'
    );

    // ----------------------------------------------------
    // Section 6: Concurrency / Race Condition Simulation
    // ----------------------------------------------------
    console.log('\n--- Section 6: Concurrency & Double Decision Protection ---');

    // Create Pass 5
    const createPass5Res = await makeRequest(
      'POST',
      '/api/passes',
      {
        purpose: 'Vessel Engine Spares Delivery',
        destination: 'Pier 5'
      },
      visitorToken
    );
    const testPass5 = createPass5Res.body.data;

    // Simulate two simultaneous decision requests (Admin 1 approves, Admin 2 rejects)
    const [concurrentRes1, concurrentRes2] = await Promise.all([
      makeRequest(
        'POST',
        `/api/passes/${testPass5.passNumber}/approve`,
        { note: 'Concurrent approval from Admin 1' },
        admin1Token
      ),
      makeRequest(
        'POST',
        `/api/passes/${testPass5.passNumber}/reject`,
        { reason: 'Concurrent rejection from Admin 2' },
        admin2Token
      )
    ]);

    const statuses = [concurrentRes1.status, concurrentRes2.status];
    const successCount = statuses.filter((s) => s === 200).length;
    const conflictCount = statuses.filter((s) => s === 400 || s === 409).length;

    assert(
      successCount === 1 && conflictCount === 1,
      'Race condition handled: exactly ONE admin decision succeeded (200) and ONE failed with conflict (400/409)'
    );

    const finalPass5 = await Pass.findOne({ passNumber: testPass5.passNumber });
    assert(
      ['approved', 'rejected'].includes(finalPass5.status),
      `Final pass status is deterministic ('${finalPass5.status}')`
    );

    // ----------------------------------------------------
    // Section 7: Listing & Pending Filter Verification
    // ----------------------------------------------------
    console.log('\n--- Section 7: Pass Listing & Pending Filtering ---');

    // Query pending passes
    const pendingPassesRes = await makeRequest('GET', '/api/passes?status=pending', null, admin1Token);
    assert(pendingPassesRes.status === 200, 'Admin can filter passes by status=pending (200)');
    assert(
      pendingPassesRes.body.data.every((p) => p.status === 'pending'),
      'All returned passes in pending query have status: pending'
    );

    // Query approved passes
    const approvedPassesRes = await makeRequest('GET', '/api/passes?status=approved', null, admin1Token);
    assert(approvedPassesRes.status === 200, 'Admin can filter passes by status=approved (200)');
    assert(
      approvedPassesRes.body.data.every((p) => p.status === 'approved'),
      'All returned passes in approved query have status: approved'
    );
    assert(
      approvedPassesRes.body.data.some((p) => p.passNumber === testPass1.passNumber),
      'Approved list contains Pass 1'
    );

    // Query rejected passes
    const rejectedPassesRes = await makeRequest('GET', '/api/passes?status=rejected', null, admin1Token);
    assert(rejectedPassesRes.status === 200, 'Admin can filter passes by status=rejected (200)');
    assert(
      rejectedPassesRes.body.data.every((p) => p.status === 'rejected'),
      'All returned passes in rejected query have status: rejected'
    );
    assert(
      rejectedPassesRes.body.data.some((p) => p.passNumber === testPass3.passNumber),
      'Rejected list contains Pass 3'
    );

    // ----------------------------------------------------
    // Section 8: Security & Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 8: Security & Secret Protection ---');

    const getApprovedPassRes = await makeRequest(
      'GET',
      `/api/passes/${testPass1.passNumber}`,
      null,
      admin1Token
    );
    const populatedAdmin = getApprovedPassRes.body.data.approvedBy;
    assert(
      populatedAdmin && populatedAdmin.name === 'Port Pass Chief Admin',
      'approvedBy populated in single pass detail endpoint'
    );
    assert(
      populatedAdmin.passwordHash === undefined,
      'approvedBy user does NOT expose passwordHash'
    );

    const populatedVisitor = getApprovedPassRes.body.data.user;
    assert(
      !populatedVisitor || populatedVisitor.passwordHash === undefined,
      'user field does NOT expose passwordHash'
    );

    // Cleanup
    await User.deleteMany({ email: /@test-approval\.com$/i });
    await Client.deleteMany({ email: /@test-approval\.com$/i });
    await Guard.deleteMany({ email: /@test-approval\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-APPROVAL-TEST-/i });
    await Pass.deleteMany({ email: /@test-approval\.com$/i });

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, 'Test execution completed without unhandled exception', error.message);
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
