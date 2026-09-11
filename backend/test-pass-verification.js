/**
 * Automated Test Suite for PPMS Guard Pass Verification + Check-In + Check-Out + Audit History (Step 7)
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
const PassVerification = require('./models/PassVerification');

const PORT = 5007;
let server;
let baseUrl;

// Tokens and state
let adminToken = '';
let visitorToken = '';
let guardAToken = '';
let guardBToken = '';
let inactiveGuardToken = '';
let unassignedGuardToken = '';

let adminUser = null;
let visitorUser = null;
let guardAUser = null;
let guardBUser = null;
let inactiveGuardUser = null;
let unassignedGuardUser = null;

let guardADoc = null;
let guardBDoc = null;
let inactiveGuardDoc = null;
let unassignedGuardDoc = null;

let gateA = null;
let gateB = null;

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
  console.log('\n======================================================================');
  console.log('   PPMS STEP 7: GUARD VERIFICATION + CHECK-IN / CHECK-OUT TEST SUITE');
  console.log('======================================================================\n');

  try {
    // 1. Start test server
    await new Promise((resolve) => {
      server = app.listen(PORT, () => {
        baseUrl = `http://localhost:${PORT}`;
        console.log(`Test server running on ${baseUrl}`);
        resolve();
      });
    });

    // Cleanup existing test records
    await User.deleteMany({ email: /@test-chk\.com$/i });
    await Client.deleteMany({ email: /@test-chk\.com$/i });
    await Guard.deleteMany({ email: /@test-chk\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-CHK-TEST-/i });
    await Pass.deleteMany({ email: /@test-chk\.com$/i });
    await PassVerification.deleteMany({ remarks: /Test Checkpoint/i });

    // ----------------------------------------------------
    // Seed Setup: Gates, Guards, Admin, Visitor
    // ----------------------------------------------------
    // Gates
    gateA = await Gate.create({
      gateCode: 'GATE-CHK-TEST-A',
      gateLetter: 'A',
      name: 'Gate A - North Terminal Checkpoint',
      sector: 'North Berth 1-2',
      status: 'open',
      trafficCount: 10
    });

    gateB = await Gate.create({
      gateCode: 'GATE-CHK-TEST-B',
      gateLetter: 'B',
      name: 'Gate B - South Container Checkpoint',
      sector: 'South Berth 3-4',
      status: 'open',
      trafficCount: 5
    });

    // Admin
    const adminPasswordHash = await User.hashPassword('AdminChkPass123!');
    adminUser = await User.create({
      name: 'Port Chief Admin',
      email: 'admin@test-chk.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '9876543200',
      status: 'active'
    });

    // Visitor
    const visitorPasswordHash = await User.hashPassword('VisitorChkPass123!');
    visitorUser = await User.create({
      name: 'Manoj Contractor',
      email: 'manoj@test-chk.com',
      passwordHash: visitorPasswordHash,
      role: 'visitor',
      phone: '9123456780',
      status: 'active'
    });
    await Client.create({
      userId: visitorUser._id,
      clientId: 'CL-CHK-901',
      name: 'Manoj Contractor',
      email: 'manoj@test-chk.com',
      phone: '9123456780',
      company: 'Adani Crane Services'
    });

    // Guard A (Assigned to Gate A)
    const guardAPasswordHash = await User.hashPassword('GuardAPass123!');
    guardAUser = await User.create({
      name: 'Officer Arjun Rathod',
      email: 'guard.a@test-chk.com',
      passwordHash: guardAPasswordHash,
      role: 'guard',
      phone: '9824055667',
      status: 'active'
    });
    guardADoc = await Guard.create({
      userId: guardAUser._id,
      badgeNumber: 'PP-SEC-CHK-101',
      name: 'Officer Arjun Rathod',
      email: 'guard.a@test-chk.com',
      phone: '9824055667',
      assignedGate: gateA._id,
      assignedGateName: gateA.name,
      status: 'on_duty'
    });
    gateA.assignedGuard = guardADoc._id;
    await gateA.save();

    // Guard B (Assigned to Gate B)
    const guardBPasswordHash = await User.hashPassword('GuardBPass123!');
    guardBUser = await User.create({
      name: 'Officer Davis GateB',
      email: 'guard.b@test-chk.com',
      passwordHash: guardBPasswordHash,
      role: 'guard',
      phone: '9876543210',
      status: 'active'
    });
    guardBDoc = await Guard.create({
      userId: guardBUser._id,
      badgeNumber: 'PP-SEC-CHK-102',
      name: 'Officer Davis GateB',
      email: 'guard.b@test-chk.com',
      phone: '9876543210',
      assignedGate: gateB._id,
      assignedGateName: gateB.name,
      status: 'on_duty'
    });
    gateB.assignedGuard = guardBDoc._id;
    await gateB.save();

    // Inactive Guard
    const inactivePasswordHash = await User.hashPassword('InactivePass123!');
    inactiveGuardUser = await User.create({
      name: 'Officer Inactive',
      email: 'guard.inactive@test-chk.com',
      passwordHash: inactivePasswordHash,
      role: 'guard',
      phone: '9888877799',
      status: 'active' // User active but Guard record inactive
    });
    inactiveGuardDoc = await Guard.create({
      userId: inactiveGuardUser._id,
      badgeNumber: 'PP-SEC-CHK-999',
      name: 'Officer Inactive',
      email: 'guard.inactive@test-chk.com',
      phone: '9888877799',
      assignedGate: gateA._id,
      assignedGateName: gateA.name,
      status: 'inactive'
    });

    // Unassigned Guard (No gate post)
    const unassignedPasswordHash = await User.hashPassword('UnassignedPass123!');
    unassignedGuardUser = await User.create({
      name: 'Officer Unassigned',
      email: 'guard.unassigned@test-chk.com',
      passwordHash: unassignedPasswordHash,
      role: 'guard',
      phone: '9888877788',
      status: 'active'
    });
    unassignedGuardDoc = await Guard.create({
      userId: unassignedGuardUser._id,
      badgeNumber: 'PP-SEC-CHK-888',
      name: 'Officer Unassigned',
      email: 'guard.unassigned@test-chk.com',
      phone: '9888877788',
      assignedGate: null,
      assignedGateName: 'Unassigned',
      status: 'on_duty'
    });

    // ----------------------------------------------------
    // Section 1: Authentication & Role Tokens
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & Role Tokens ---');

    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@test-chk.com',
      password: 'AdminChkPass123!'
    });
    assert(adminLoginRes.status === 200, 'Admin login (200)');
    adminToken = adminLoginRes.body.data.token;

    const visitorLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'manoj@test-chk.com',
      password: 'VisitorChkPass123!'
    });
    assert(visitorLoginRes.status === 200, 'Visitor login (200)');
    visitorToken = visitorLoginRes.body.data.token;

    const guardALoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.a@test-chk.com',
      password: 'GuardAPass123!'
    });
    assert(guardALoginRes.status === 200, 'Guard A login (200)');
    guardAToken = guardALoginRes.body.data.token;

    const guardBLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.b@test-chk.com',
      password: 'GuardBPass123!'
    });
    assert(guardBLoginRes.status === 200, 'Guard B login (200)');
    guardBToken = guardBLoginRes.body.data.token;

    const inactiveLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.inactive@test-chk.com',
      password: 'InactivePass123!'
    });
    assert(inactiveLoginRes.status === 200, 'Inactive Guard login (200)');
    inactiveGuardToken = inactiveLoginRes.body.data.token;

    const unassignedLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard.unassigned@test-chk.com',
      password: 'UnassignedPass123!'
    });
    assert(unassignedLoginRes.status === 200, 'Unassigned Guard login (200)');
    unassignedGuardToken = unassignedLoginRes.body.data.token;

    // ----------------------------------------------------
    // Section 2: Role-Based Access Control on Checkpoint APIs
    // ----------------------------------------------------
    console.log('\n--- Section 2: Role-Based Access Control ---');

    // Create a base approved pass at Gate A for RBAC tests
    const pass1Doc = await Pass.create({
      passNumber: 'PP-2026-7001',
      visitorName: 'Manoj Contractor',
      email: 'manoj@test-chk.com',
      phone: '9123456780',
      company: 'Adani Crane Services',
      passType: 'contractor',
      purpose: 'Gantry Hydraulic Service',
      destination: 'Berth 1',
      duration: '1 Day',
      vehicleNumber: 'GJ-06-AA-1122',
      status: 'approved',
      gate: gateA._id,
      gateName: gateA.name,
      qrCodeData: 'PP-2026-7001'
    });

    // Unauthenticated requests
    const unauthVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-2026-7001' });
    assert(unauthVerify.status === 401, 'Unauthenticated verify returns 401');

    const unauthCheckIn = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: 'PP-2026-7001' });
    assert(unauthCheckIn.status === 401, 'Unauthenticated check-in returns 401');

    const unauthCheckOut = await makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: 'PP-2026-7001' });
    assert(unauthCheckOut.status === 401, 'Unauthenticated check-out returns 401');

    // Visitor attempts checkpoint actions -> 403 Forbidden
    const visitorVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-2026-7001' }, visitorToken);
    assert(visitorVerify.status === 403, 'Visitor cannot verify passes (403 Forbidden)');

    const visitorCheckIn = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: 'PP-2026-7001' }, visitorToken);
    assert(visitorCheckIn.status === 403, 'Visitor cannot check-in passes (403 Forbidden)');

    const visitorCheckOut = await makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: 'PP-2026-7001' }, visitorToken);
    assert(visitorCheckOut.status === 403, 'Visitor cannot check-out passes (403 Forbidden)');

    // Inactive Guard cannot verify -> 403 Forbidden
    const inactiveVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-2026-7001' }, inactiveGuardToken);
    assert(inactiveVerify.status === 403, 'Inactive Guard cannot verify passes (403 Forbidden)');

    // Guard without assigned gate cannot perform checkpoint operations -> 403 Forbidden
    const unassignedVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-2026-7001' }, unassignedGuardToken);
    assert(unassignedVerify.status === 403, 'Guard without assigned gate cannot verify passes (403 Forbidden)');

    // ----------------------------------------------------
    // Section 3: Pass Verification Workflow
    // ----------------------------------------------------
    console.log('\n--- Section 3: Pass Verification Workflow ---');

    // Verify non-existent pass -> 404
    const notFoundVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-NON-EXISTENT' }, guardAToken);
    assert(notFoundVerify.status === 404, 'Non-existent pass returns 404 Not Found');

    // Guard B tries to verify pass designated for Gate A -> 403 Forbidden (Gate Mismatch)
    const wrongGateVerify = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: 'PP-2026-7001' }, guardBToken);
    assert(wrongGateVerify.status === 403, 'Guard at Gate B cannot verify pass designated for Gate A (403 Gate Mismatch)');

    // Seed passes with various invalid statuses
    const pendingPass = await Pass.create({
      passNumber: 'PP-2026-PENDING',
      visitorName: 'Pending Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Pending Visit',
      status: 'pending',
      gate: gateA._id,
      gateName: gateA.name
    });
    const rejectedPass = await Pass.create({
      passNumber: 'PP-2026-REJECTED',
      visitorName: 'Rejected Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Rejected Visit',
      status: 'rejected',
      rejectReason: 'Security Alert',
      gate: gateA._id,
      gateName: gateA.name
    });
    const cancelledPass = await Pass.create({
      passNumber: 'PP-2026-CANCELLED',
      visitorName: 'Cancelled Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Cancelled Visit',
      status: 'cancelled',
      gate: gateA._id,
      gateName: gateA.name
    });
    const expiredPass = await Pass.create({
      passNumber: 'PP-2026-EXPIRED',
      visitorName: 'Expired Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Expired Visit',
      status: 'approved',
      validFrom: new Date(Date.now() - 86400000 * 5),
      validUntil: new Date(Date.now() - 86400000), // Expired 1 day ago
      gate: gateA._id,
      gateName: gateA.name
    });
    const usedPass = await Pass.create({
      passNumber: 'PP-2026-USED',
      visitorName: 'Used Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Used Visit',
      status: 'used',
      gate: gateA._id,
      gateName: gateA.name
    });

    // Verification state rules
    const verifyPending = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: pendingPass.passNumber }, guardAToken);
    assert(verifyPending.status === 400, 'Pending pass cannot be verified (400 Bad Request)');

    const verifyRejected = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: rejectedPass.passNumber }, guardAToken);
    assert(verifyRejected.status === 400, 'Rejected pass cannot be verified (400 Bad Request)');

    const verifyCancelled = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: cancelledPass.passNumber }, guardAToken);
    assert(verifyCancelled.status === 400, 'Cancelled pass cannot be verified (400 Bad Request)');

    const verifyExpired = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: expiredPass.passNumber }, guardAToken);
    assert(verifyExpired.status === 410 || verifyExpired.status === 400, 'Expired pass cannot be verified (410/400)');

    const verifyUsed = await makeRequest('POST', '/api/pass-verifications/verify', { passNumber: usedPass.passNumber }, guardAToken);
    assert(verifyUsed.status === 400, 'Used pass cannot be verified (400 Bad Request)');

    // Invalid QR credential signature
    const invalidQrVerify = await makeRequest(
      'POST',
      '/api/pass-verifications/verify',
      { passNumber: pass1Doc.passNumber, qrCodeData: 'TAMPERED-QR-SIGNATURE' },
      guardAToken
    );
    assert(invalidQrVerify.status === 400, 'Tampered QR credential fails verification (400 Bad Request)');

    // Guard A successfully verifies Pass 1 (Approved)
    const validVerify = await makeRequest(
      'POST',
      '/api/pass-verifications/verify',
      { passNumber: pass1Doc.passNumber, qrCodeData: pass1Doc.qrCodeData, remarks: 'Test Checkpoint Verification' },
      guardAToken
    );
    assert(validVerify.status === 200, 'Guard A verifies valid approved pass (200 OK)');
    assert(validVerify.body.data.pass.status === 'approved', 'Pass status remains approved (verification does not auto-check-in)');
    assert(validVerify.body.data.guard.badgeNumber === guardADoc.badgeNumber, 'Guard context returned in verification response');
    assert(validVerify.body.data.gate.gateCode === gateA.gateCode, 'Gate context returned in verification response');

    // ----------------------------------------------------
    // Section 4: Pass Check-In Workflow (approved -> active)
    // ----------------------------------------------------
    console.log('\n--- Section 4: Pass Check-In Workflow ---');

    // Attempt check-in on invalid statuses
    const checkInPending = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: pendingPass.passNumber }, guardAToken);
    assert(checkInPending.status === 400, 'Pending pass cannot check in (400)');

    const checkInRejected = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: rejectedPass.passNumber }, guardAToken);
    assert(checkInRejected.status === 400, 'Rejected pass cannot check in (400)');

    const checkInCancelled = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: cancelledPass.passNumber }, guardAToken);
    assert(checkInCancelled.status === 400, 'Cancelled pass cannot check in (400)');

    const checkInExpired = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: expiredPass.passNumber }, guardAToken);
    assert(checkInExpired.status === 410 || checkInExpired.status === 400, 'Expired pass cannot check in (410/400)');

    // Guard B tries to check-in Pass 1 (designated for Gate A) -> 403 Forbidden
    const checkInWrongGate = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: pass1Doc.passNumber }, guardBToken);
    assert(checkInWrongGate.status === 403, 'Guard B cannot check in Gate A pass (403 Gate Mismatch)');

    const initialTrafficCount = (await Gate.findById(gateA._id)).trafficCount;

    // Guard A successfully checks in Pass 1 with forged checkInTime
    const beforeCheckIn = new Date().getTime();
    const checkInRes = await makeRequest(
      'POST',
      '/api/pass-verifications/check-in',
      {
        passNumber: pass1Doc.passNumber,
        checkInTime: '2020-01-01T00:00:00.000Z', // Forged time should be ignored
        remarks: 'Test Checkpoint Entry'
      },
      guardAToken
    );
    const afterCheckIn = new Date().getTime();

    assert(checkInRes.status === 200, 'Guard A checks in approved pass (200 OK)');
    assert(checkInRes.body.data.pass.status === 'active', 'Pass status transitioned to active');

    const recordedInTime = new Date(checkInRes.body.data.pass.checkInTime).getTime();
    assert(
      recordedInTime >= beforeCheckIn - 1000 && recordedInTime <= afterCheckIn + 1000,
      'Server sets authoritative checkInTime (client-supplied time ignored)'
    );

    // Verify PassVerification audit record created for check-in
    assert(checkInRes.body.data.verification !== null, 'PassVerification record returned in response');
    assert(checkInRes.body.data.verification.action === 'check_in', 'Audit record action is check_in');
    assert(
      String(checkInRes.body.data.verification.guard) === String(guardADoc._id),
      'Audit record records Guard A ObjectId'
    );
    assert(
      String(checkInRes.body.data.verification.gate) === String(gateA._id),
      'Audit record records Gate A ObjectId'
    );

    // Verify Gate trafficCount incremented
    const updatedGateA = await Gate.findById(gateA._id);
    assert(
      updatedGateA.trafficCount === initialTrafficCount + 1,
      'Gate A trafficCount incremented by 1 on successful check-in'
    );

    // Duplicate check-in -> 409 Conflict
    const dupCheckIn = await makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: pass1Doc.passNumber }, guardAToken);
    assert(dupCheckIn.status === 409, 'Duplicate check-in rejected with 409 Conflict');

    // Verify no extra traffic count on duplicate check-in
    const gateAfterDup = await Gate.findById(gateA._id);
    assert(
      gateAfterDup.trafficCount === initialTrafficCount + 1,
      'Duplicate check-in does NOT increment trafficCount'
    );

    // ----------------------------------------------------
    // Section 5: Pass Check-Out Workflow (active -> used)
    // ----------------------------------------------------
    console.log('\n--- Section 5: Pass Check-Out Workflow ---');

    // Create a new approved pass 2 (never checked in) to test checking out un-checked-in pass
    const pass2Doc = await Pass.create({
      passNumber: 'PP-2026-7002',
      visitorName: 'Suresh Contractor',
      email: 'manoj@test-chk.com',
      purpose: 'Crane Maintenance',
      status: 'approved',
      gate: gateA._id,
      gateName: gateA.name
    });

    const checkOutUnCheckedIn = await makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: pass2Doc.passNumber }, guardAToken);
    assert(checkOutUnCheckedIn.status === 400, 'Pass without check-in cannot check out (400 Bad Request)');

    // Guard A successfully checks out Pass 1 (currently active)
    const beforeCheckOut = new Date().getTime();
    const checkOutRes = await makeRequest(
      'POST',
      '/api/pass-verifications/check-out',
      {
        passNumber: pass1Doc.passNumber,
        checkOutTime: '2020-01-01T00:00:00.000Z', // Forged time should be ignored
        remarks: 'Test Checkpoint Departure'
      },
      guardAToken
    );
    const afterCheckOut = new Date().getTime();

    assert(checkOutRes.status === 200, 'Guard A checks out active pass (200 OK)');
    assert(checkOutRes.body.data.pass.status === 'used', 'Pass status transitioned to used');

    const recordedOutTime = new Date(checkOutRes.body.data.pass.checkOutTime).getTime();
    assert(
      recordedOutTime >= beforeCheckOut - 1000 && recordedOutTime <= afterCheckOut + 1000,
      'Server sets authoritative checkOutTime'
    );

    // Verify PassVerification audit record created for check-out
    assert(checkOutRes.body.data.verification !== null, 'PassVerification record returned for check-out');
    assert(checkOutRes.body.data.verification.action === 'check_out', 'Audit record action is check_out');
    assert(
      String(checkOutRes.body.data.verification.guard) === String(guardADoc._id),
      'Audit record records Guard A'
    );

    // Duplicate check-out -> 409 Conflict
    const dupCheckOut = await makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: pass1Doc.passNumber }, guardAToken);
    assert(dupCheckOut.status === 409, 'Duplicate check-out rejected with 409 Conflict');

    // ----------------------------------------------------
    // Section 6: Concurrency & Atomic Race Condition Protection
    // ----------------------------------------------------
    console.log('\n--- Section 6: Concurrency & Race Condition Protection ---');

    // Seed Pass 3 for concurrent check-in
    const pass3Doc = await Pass.create({
      passNumber: 'PP-2026-7003',
      visitorName: 'Concurrent Visitor',
      email: 'manoj@test-chk.com',
      purpose: 'Concurrent Testing',
      status: 'approved',
      gate: gateA._id,
      gateName: gateA.name
    });

    // Fire 2 simultaneous check-in requests
    const [concurrentCheckIn1, concurrentCheckIn2] = await Promise.all([
      makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: pass3Doc.passNumber }, guardAToken),
      makeRequest('POST', '/api/pass-verifications/check-in', { passNumber: pass3Doc.passNumber }, guardAToken)
    ]);

    const checkInStatuses = [concurrentCheckIn1.status, concurrentCheckIn2.status];
    assert(
      checkInStatuses.filter((s) => s === 200).length === 1 &&
        checkInStatuses.filter((s) => s === 409).length === 1,
      'Simultaneous check-ins handled: exactly ONE succeeded (200) and ONE failed with conflict (409)'
    );

    // Verify only ONE check_in audit record created for Pass 3
    const pass3AuditRecords = await PassVerification.find({ pass: pass3Doc._id, action: 'check_in' });
    assert(pass3AuditRecords.length === 1, 'Failed concurrent check-in did NOT create stray audit record');

    // Fire 2 simultaneous check-out requests on Pass 3
    const [concurrentCheckOut1, concurrentCheckOut2] = await Promise.all([
      makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: pass3Doc.passNumber }, guardAToken),
      makeRequest('POST', '/api/pass-verifications/check-out', { passNumber: pass3Doc.passNumber }, guardAToken)
    ]);

    const checkOutStatuses = [concurrentCheckOut1.status, concurrentCheckOut2.status];
    assert(
      checkOutStatuses.filter((s) => s === 200).length === 1 &&
        checkOutStatuses.filter((s) => s === 409).length === 1,
      'Simultaneous check-outs handled: exactly ONE succeeded (200) and ONE failed with conflict (409)'
    );

    // ----------------------------------------------------
    // Section 7: Audit Trail & History Verification
    // ----------------------------------------------------
    console.log('\n--- Section 7: Audit Trail & History Verification ---');

    // Visitor attempts to query network audit history -> 403 Forbidden
    const visitorHistoryRes = await makeRequest('GET', '/api/pass-verifications/history', null, visitorToken);
    assert(visitorHistoryRes.status === 403, 'Visitor cannot access network verification history (403)');

    // Guard A queries verification history (Guard receives events for their gate)
    const guardHistoryRes = await makeRequest('GET', '/api/pass-verifications/history', null, guardAToken);
    assert(guardHistoryRes.status === 200, 'Guard A can view checkpoint history (200 OK)');
    assert(guardHistoryRes.body.data.length >= 2, 'History includes check-in and check-out events');

    // Admin queries all history
    const adminHistoryRes = await makeRequest('GET', '/api/pass-verifications/history', null, adminToken);
    assert(adminHistoryRes.status === 200, 'Admin can view global verification history (200 OK)');
    assert(adminHistoryRes.body.total >= 3, 'Admin total includes all events across network');

    // Admin queries specific action filter
    const actionFilterRes = await makeRequest('GET', '/api/pass-verifications/history?action=check_in', null, adminToken);
    assert(actionFilterRes.status === 200, 'Filter by action=check_in returns 200');
    assert(
      actionFilterRes.body.data.every((v) => v.action === 'check_in'),
      'All records match action: check_in'
    );

    // Query history for specific pass ID
    const pass1HistoryRes = await makeRequest('GET', `/api/pass-verifications/pass/${pass1Doc._id}`, null, guardAToken);
    assert(pass1HistoryRes.status === 200, 'Can query audit history for specific pass (200 OK)');
    assert(pass1HistoryRes.body.data.count >= 2, 'Pass 1 has verified, check_in, and check_out events');

    // ----------------------------------------------------
    // Section 8: Security & Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 8: Security & Secret Protection ---');

    const historySecretCheck = adminHistoryRes.body.data[0];
    assert(
      !historySecretCheck.guardUser || historySecretCheck.guardUser.passwordHash === undefined,
      'Populated guardUser in verification history does NOT expose passwordHash'
    );

    // Cleanup
    await User.deleteMany({ email: /@test-chk\.com$/i });
    await Client.deleteMany({ email: /@test-chk\.com$/i });
    await Guard.deleteMany({ email: /@test-chk\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-CHK-TEST-/i });
    await Pass.deleteMany({ email: /@test-chk\.com$/i });
    await PassVerification.deleteMany({ remarks: /Test Checkpoint/i });

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, 'Test execution completed without unhandled exception', error.message);
  } finally {
    if (server) {
      server.close();
    }
  }

  console.log('\n======================================================================');
  console.log(`TEST SUMMARY: ${passedTests}/${totalTests} tests passed (${failedTests} failures)`);
  console.log('======================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runTests();
