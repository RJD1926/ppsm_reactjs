/**
 * PPMS FINAL COMPREHENSIVE AUDIT TEST SUITE
 * Tests all end-to-end workflows, security constraints, state machine rules,
 * RBAC policies, and cleans up QA data.
 */

const http = require('http');
const path = require('path');
const backendDir = 'd:/ppsm-react/backend';
const mongoose = require(path.join(backendDir, 'node_modules', 'mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules', 'dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ppms';
const TEST_PORT = 5009;
let server;
let app;

// Import models
const User = require('d:/ppsm-react/backend/models/User');
const Client = require('d:/ppsm-react/backend/models/Client');
const Guard = require('d:/ppsm-react/backend/models/Guard');
const Gate = require('d:/ppsm-react/backend/models/Gate');
const Pass = require('d:/ppsm-react/backend/models/Pass');
const PassVerification = require('d:/ppsm-react/backend/models/PassVerification');

// Helper to make HTTP requests to test server
function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (data) {
      headers['Content-Length'] = Buffer.byteLength(data);
    }

    const req = http.request(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path,
        method,
        headers
      },
      (res) => {
        let responseBody = '';
        res.on('data', (chunk) => {
          responseBody += chunk;
        });
        res.on('end', () => {
          try {
            const json = JSON.parse(responseBody);
            resolve({ status: res.statusCode, headers: res.headers, body: json });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, body: responseBody });
          }
        });
      }
    );

    req.on('error', reject);

    if (data) {
      req.write(data);
    }
    req.end();
  });
}

let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runAudit() {
  console.log('\n======================================================================');
  console.log('   PPMS FINAL QUALITY, SECURITY, RBAC & E2E INTEGRATION AUDIT');
  console.log('======================================================================\n');

  // Start Express Test Server
  process.env.PORT = TEST_PORT;
  process.env.NODE_ENV = 'test';
  app = require('d:/ppsm-react/backend/server');

  server = app.listen(TEST_PORT, () => {
    console.log(`Audit Test Server running on http://localhost:${TEST_PORT}`);
  });

  await mongoose.connect(MONGO_URI);
  console.log(`Connected to MongoDB: ${MONGO_URI}\n`);

  // Clean previous test data with prefix 'AUDIT_' or 'audit.'
  await User.deleteMany({ email: { $regex: /audit/i } });
  await Client.deleteMany({ email: { $regex: /audit/i } });
  await Guard.deleteMany({ badgeNumber: { $regex: /AUD/i } });
  await Gate.deleteMany({ gateCode: { $regex: /AUD/i } });
  await Pass.deleteMany({ purpose: { $regex: /Audit/i } });
  await PassVerification.deleteMany({ remarks: { $regex: /Audit/i } });

  // 1. Setup Test Infrastructure & Accounts
  console.log('--- Phase 1: Accounts & Gate Infrastructure Setup ---');
  
  // Gate 1 & Gate 2
  const gateA = await Gate.create({
    gateCode: 'AUD-GATE-A',
    gateLetter: 'A',
    name: 'Audit Gate A - North Terminal',
    sector: 'North Terminal',
    status: 'open',
    trafficCount: 0
  });

  const gateB = await Gate.create({
    gateCode: 'AUD-GATE-B',
    gateLetter: 'B',
    name: 'Audit Gate B - South Terminal',
    sector: 'South Terminal',
    status: 'open',
    trafficCount: 0
  });

  // Admin User
  const adminPasswordHash = await User.hashPassword('AdminPass123!');
  const adminUser = await User.create({
    name: 'Audit Administrator',
    email: 'audit.admin@portpass.port',
    passwordHash: adminPasswordHash,
    role: 'admin',
    status: 'active'
  });

  // Guard User & Profile
  const guardPasswordHash = await User.hashPassword('GuardPass123!');
  const guardUser = await User.create({
    name: 'Audit Guard Officer',
    email: 'audit.guard@portpass.port',
    passwordHash: guardPasswordHash,
    role: 'guard',
    status: 'active'
  });

  const guardProfile = await Guard.create({
    userId: guardUser._id,
    badgeNumber: 'AUD-GD-01',
    name: guardUser.name,
    email: guardUser.email,
    assignedGate: gateA._id,
    assignedGateName: gateA.name,
    status: 'on_duty'
  });

  await Gate.findByIdAndUpdate(gateA._id, { assignedGuard: guardProfile._id });

  assert(adminUser._id && guardUser._id && gateA._id, 'Infrastructure & test accounts initialized');

  // 2. Authentication & Password Security
  console.log('\n--- Phase 2: Authentication & Password Security Audit ---');
  
  // Admin Login
  const adminLoginRes = await request('POST', '/api/auth/login', {
    email: 'audit.admin@portpass.port',
    password: 'AdminPass123!'
  });
  assert(adminLoginRes.status === 200, 'Admin login returns 200 OK');
  assert(adminLoginRes.body.data.token, 'Admin receives JWT token');
  assert(!adminLoginRes.body.data.user.passwordHash, 'Admin response does NOT expose passwordHash');
  const adminToken = adminLoginRes.body.data.token;

  // Guard Login
  const guardLoginRes = await request('POST', '/api/auth/login', {
    email: 'audit.guard@portpass.port',
    password: 'GuardPass123!'
  });
  assert(guardLoginRes.status === 200, 'Guard login returns 200 OK');
  assert(!guardLoginRes.body.data.user.passwordHash, 'Guard response does NOT expose passwordHash');
  const guardToken = guardLoginRes.body.data.token;

  // Visitor Registration via public API
  const visitorRegRes = await request('POST', '/api/auth/register', {
    name: 'Audit Test Visitor',
    email: 'audit.visitor@contractor.com',
    password: 'VisitorPass123!',
    phone: '+91 9876543210',
    role: 'visitor',
    clientId: 'AUD-C-01',
    company: 'Audit Logistics Corp',
    gender: 'male',
    idProofType: 'passport',
    idProofNumber: 'A12345678'
  });
  assert(visitorRegRes.status === 201, 'Visitor registered via API with 201 Created');
  assert(visitorRegRes.body.data.token, 'Visitor receives JWT token');
  assert(!visitorRegRes.body.data.user.passwordHash, 'Visitor response does NOT expose passwordHash');
  const visitorToken = visitorRegRes.body.data.token;

  // Check Visitor profile
  const meRes = await request('GET', '/api/auth/me', null, visitorToken);
  assert(meRes.status === 200, 'Visitor can fetch own profile via GET /api/auth/me');
  assert(meRes.body.data.user.role === 'visitor', 'Profile confirms visitor role');
  assert(!meRes.body.data.user.passwordHash, 'GET /api/auth/me does NOT expose passwordHash');

  // Test privilege escalation attack during registration
  const hackerRegRes = await request('POST', '/api/auth/register', {
    name: 'Hacker User',
    email: 'audit.hacker@evil.com',
    password: 'Password123!',
    role: 'admin' // Attempting privilege escalation
  });
  assert(hackerRegRes.status === 403, 'Public registration rejects attempts to register as "admin" (403 Forbidden)');

  // 3. Complete End-to-End Lifecycle: Apply -> Pending -> Approve -> Verify -> Check-In -> Active -> Check-Out -> Used
  console.log('\n--- Phase 3: Complete End-to-End Business Lifecycle ---');

  // Visitor creates pass
  const passCreateRes = await request('POST', '/api/passes', {
    visitorName: 'Audit Test Visitor',
    purpose: 'Audit Inspection & Cargo Audit',
    destination: 'Berth 1 - Main Container Terminal',
    duration: '1 Day',
    vehicleNumber: 'KA-01-AUD-1001',
    gate: gateA._id
  }, visitorToken);

  assert(passCreateRes.status === 201, 'Visitor creates pass request (201 Created)');
  const pass1 = passCreateRes.body.data;
  assert(pass1.status === 'pending', 'Newly created pass status is "pending"');
  assert(pass1.passNumber && pass1.passNumber.startsWith('PP-'), 'Pass received unique passNumber');

  // Admin views pending passes
  const pendingPassesRes = await request('GET', '/api/passes?status=pending', null, adminToken);
  assert(pendingPassesRes.status === 200, 'Admin can list pending passes');
  const foundPending = (pendingPassesRes.body.data || []).some(p => p.passNumber === pass1.passNumber);
  assert(foundPending, 'Admin sees newly created pass in pending list');

  // Guard attempts check-in on pending pass -> MUST FAIL
  const earlyCheckInRes = await request('POST', '/api/pass-verifications/check-in', {
    passNumber: pass1.passNumber
  }, guardToken);
  assert(earlyCheckInRes.status === 400, 'Guard cannot check-in pending pass (400 Bad Request)');

  // Admin Approves pass
  const approveRes = await request('POST', `/api/passes/${pass1.passNumber}/approve`, {
    authorizedByNote: 'Security Clearance Approved by Audit Admin'
  }, adminToken);
  assert(approveRes.status === 200, 'Admin approves pass (200 OK)');
  assert(approveRes.body.data.status === 'approved', 'Pass status transitioned to "approved"');
  assert(approveRes.body.data.approvedBy, 'Pass records approvedBy Admin ID');

  // Visitor checks status
  const visitorMyPasses = await request('GET', '/api/passes/my', null, visitorToken);
  assert(visitorMyPasses.status === 200, 'Visitor can view own passes');
  const myPass1 = (visitorMyPasses.body.data || []).find(p => p.passNumber === pass1.passNumber);
  assert(myPass1 && myPass1.status === 'approved', 'Visitor sees updated status "approved"');

  // Guard verifies pass at checkpoint Gate A
  const verifyRes = await request('POST', '/api/pass-verifications/verify', {
    passNumber: pass1.passNumber,
    qrCodeData: pass1.passNumber
  }, guardToken);
  assert(verifyRes.status === 200, 'Guard verifies valid approved pass at Gate A (200 OK)');
  assert(verifyRes.body.success === true && verifyRes.body.data.pass, 'Verification confirms pass validity');
  assert(verifyRes.body.data.pass.status === 'approved', 'Verification does not auto-check-in');

  // Guard performs Check-In
  const checkInRes = await request('POST', '/api/pass-verifications/check-in', {
    passNumber: pass1.passNumber
  }, guardToken);
  assert(checkInRes.status === 200, 'Guard executes check-in (200 OK)');
  assert(checkInRes.body.data.pass.status === 'active', 'Pass status transitioned to "active"');
  assert(checkInRes.body.data.pass.checkInTime, 'Server generated authoritative checkInTime');

  // Duplicate Check-In -> MUST FAIL (409 Conflict)
  const dupCheckInRes = await request('POST', '/api/pass-verifications/check-in', {
    passNumber: pass1.passNumber
  }, guardToken);
  assert(dupCheckInRes.status === 409, 'Duplicate check-in rejected with 409 Conflict');

  // Visitor checks active status
  const activePassCheck = await request('GET', `/api/passes/${pass1.passNumber}`, null, visitorToken);
  assert(activePassCheck.body.data.status === 'active', 'Visitor confirms active status inside port');

  // Guard performs Check-Out
  const checkOutRes = await request('POST', '/api/pass-verifications/check-out', {
    passNumber: pass1.passNumber
  }, guardToken);
  assert(checkOutRes.status === 200, 'Guard executes check-out (200 OK)');
  assert(checkOutRes.body.data.pass.status === 'used', 'Pass status transitioned to "used"');
  assert(checkOutRes.body.data.pass.checkOutTime, 'Server generated authoritative checkOutTime');

  // Duplicate Check-Out -> MUST FAIL (409 Conflict)
  const dupCheckOutRes = await request('POST', '/api/pass-verifications/check-out', {
    passNumber: pass1.passNumber
  }, guardToken);
  assert(dupCheckOutRes.status === 409, 'Duplicate check-out rejected with 409 Conflict');

  // 4. Rejection & Cancellation Workflows
  console.log('\n--- Phase 4: Rejection & Cancellation Workflows ---');

  // Pass 2: Rejection Flow
  const pass2Create = await request('POST', '/api/passes', {
    visitorName: 'Audit Test Visitor',
    purpose: 'Audit Rejection Test',
    destination: 'Berth 2',
    gate: gateA._id
  }, visitorToken);
  const pass2 = pass2Create.body.data;

  const rejectRes = await request('POST', `/api/passes/${pass2.passNumber}/reject`, {
    rejectReason: 'Incomplete security documentation'
  }, adminToken);
  assert(rejectRes.status === 200, 'Admin rejects pass (200 OK)');
  assert(rejectRes.body.data.status === 'rejected', 'Pass status transitioned to "rejected"');
  assert(rejectRes.body.data.rejectReason === 'Incomplete security documentation', 'Rejection reason recorded');

  // Guard cannot verify or check in rejected pass
  const rejectVerify = await request('POST', '/api/pass-verifications/verify', { passNumber: pass2.passNumber }, guardToken);
  assert(rejectVerify.status === 400, 'Guard cannot verify rejected pass (400 Bad Request)');

  // Pass 3: Cancellation Flow
  const pass3Create = await request('POST', '/api/passes', {
    visitorName: 'Audit Test Visitor',
    purpose: 'Audit Cancellation Test',
    destination: 'Berth 3',
    gate: gateA._id
  }, visitorToken);
  const pass3 = pass3Create.body.data;

  const cancelRes = await request('PATCH', `/api/passes/${pass3.passNumber}/cancel`, {
    cancelReason: 'Visitor cancelled trip'
  }, visitorToken);
  assert(cancelRes.status === 200, 'Visitor cancels pass (200 OK)');
  assert(cancelRes.body.data.status === 'cancelled', 'Pass status transitioned to "cancelled"');

  // Guard cannot check in cancelled pass
  const cancelCheckIn = await request('POST', '/api/pass-verifications/check-in', { passNumber: pass3.passNumber }, guardToken);
  assert(cancelCheckIn.status === 400, 'Guard cannot check-in cancelled pass (400 Bad Request)');

  // 5. Role-Based Access Control (RBAC) Security
  console.log('\n--- Phase 5: RBAC & Permission Enforcement Audit ---');

  // Visitor cannot access Admin Client Management
  const visClientsRes = await request('GET', '/api/clients', null, visitorToken);
  assert(visClientsRes.status === 403, 'Visitor cannot list clients (403 Forbidden)');

  // Visitor cannot access Guard Management
  const visGuardsRes = await request('GET', '/api/guards', null, visitorToken);
  assert(visGuardsRes.status === 403, 'Visitor cannot list guards (403 Forbidden)');

  // Visitor cannot approve pass
  const visApproveRes = await request('POST', `/api/passes/${pass1.passNumber}/approve`, {}, visitorToken);
  assert(visApproveRes.status === 403, 'Visitor cannot approve passes (403 Forbidden)');

  // Visitor cannot verify passes
  const visVerifyRes = await request('POST', '/api/pass-verifications/verify', { passNumber: pass1.passNumber }, visitorToken);
  assert(visVerifyRes.status === 403, 'Visitor cannot verify passes (403 Forbidden)');

  // Visitor cannot check-in passes
  const visCheckInRes = await request('POST', '/api/pass-verifications/check-in', { passNumber: pass1.passNumber }, visitorToken);
  assert(visCheckInRes.status === 403, 'Visitor cannot execute check-in (403 Forbidden)');

  // Guard cannot approve pass
  const guardApproveRes = await request('POST', `/api/passes/${pass1.passNumber}/approve`, {}, guardToken);
  assert(guardApproveRes.status === 403, 'Guard cannot approve passes (403 Forbidden)');

  // Guard cannot manage clients
  const guardClientsRes = await request('POST', '/api/clients', { name: 'Test' }, guardToken);
  assert(guardClientsRes.status === 403, 'Guard cannot create clients (403 Forbidden)');

  // Unauthenticated requests
  const noAuthRes = await request('GET', '/api/passes');
  assert(noAuthRes.status === 401, 'Unauthenticated request returns 401 Unauthorized');

  // 6. Checkpoint Security & Gate Mismatch
  console.log('\n--- Phase 6: Checkpoint Security & Gate Enforcement ---');

  // Create Pass specifically for Gate B
  const passGateB = await request('POST', '/api/passes', {
    visitorName: 'Audit Gate B Visitor',
    purpose: 'Gate Mismatch Test',
    destination: 'South Terminal',
    gate: gateB._id
  }, visitorToken);
  const pGateB = passGateB.body.data;
  await request('POST', `/api/passes/${pGateB.passNumber}/approve`, {}, adminToken);

  // Guard stationed at Gate A attempts to verify pass for Gate B
  const mismatchRes = await request('POST', '/api/pass-verifications/verify', {
    passNumber: pGateB.passNumber
  }, guardToken);
  assert(mismatchRes.status === 403, 'Guard at Gate A cannot verify Gate B pass (403 Gate Mismatch)');

  // 7. Audit Trail & Analytics Consistency
  console.log('\n--- Phase 7: Audit Trail & Analytics Verification ---');

  const historyRes = await request('GET', `/api/pass-verifications/pass/${pass1.passNumber}`, null, adminToken);
  assert(historyRes.status === 200, 'Admin can retrieve pass audit history');
  const auditEvents = (historyRes.body.data && historyRes.body.data.verifications) || [];
  const actions = auditEvents.map(e => e.action);
  assert(actions.includes('verified') && actions.includes('check_in') && actions.includes('check_out'), 'Audit trail records verified, check_in, and check_out events');

  const adminDashboard = await request('GET', '/api/reports/dashboard/admin', null, adminToken);
  assert(adminDashboard.status === 200, 'Admin dashboard metrics retrieved (200 OK)');
  assert(typeof adminDashboard.body.data.metrics.totalPasses === 'number', 'Admin dashboard includes totalPasses metric');

  // 8. Clean up QA Test Data
  console.log('\n--- Phase 8: QA Test Data Cleanup ---');
  await User.deleteMany({ email: { $regex: /audit/i } });
  await Client.deleteMany({ email: { $regex: /audit/i } });
  await Guard.deleteMany({ badgeNumber: { $regex: /AUD/i } });
  await Gate.deleteMany({ gateCode: { $regex: /AUD/i } });
  await Pass.deleteMany({ purpose: { $regex: /Audit/i } });
  await PassVerification.deleteMany({ remarks: { $regex: /Audit/i } });
  console.log('  ✓ Temporary QA records cleaned from MongoDB database.');

  console.log('\n======================================================================');
  console.log(`AUDIT TEST SUMMARY: ${passedTests}/${passedTests + failedTests} tests passed (${failedTests} failures)`);
  console.log('======================================================================\n');

  server.close();
  await mongoose.disconnect();

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAudit().catch((err) => {
  console.error('Audit execution error:', err);
  if (server) server.close();
  mongoose.disconnect();
  process.exit(1);
});
