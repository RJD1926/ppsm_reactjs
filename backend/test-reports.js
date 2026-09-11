/**
 * Automated Test Suite for PPMS Reports, Analytics & Dashboard Statistics (Step 8)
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

const PORT = 5008;
let server;
let baseUrl;

// Tokens & State
let adminToken = '';
let guardToken = '';
let visitorToken = '';

let adminUser = null;
let guardUser = null;
let visitorUser = null;
let guardDoc = null;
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
  console.log('\n======================================================================');
  console.log('   PPMS STEP 8: REPORTS, ANALYTICS & DASHBOARDS TEST SUITE');
  console.log('======================================================================\n');

  try {
    // 1. Start server
    await new Promise((resolve) => {
      server = app.listen(PORT, () => {
        baseUrl = `http://localhost:${PORT}`;
        console.log(`Test server running on ${baseUrl}`);
        resolve();
      });
    });

    // Clean up test collections
    await User.deleteMany({ email: /@test-report\.com$/i });
    await Client.deleteMany({ email: /@test-report\.com$/i });
    await Guard.deleteMany({ email: /@test-report\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-RPT-TEST-/i });
    await Pass.deleteMany({ email: /@test-report\.com$/i });
    await PassVerification.deleteMany({ remarks: /Report Test/i });

    // Seed Gate
    testGate = await Gate.create({
      gateCode: 'GATE-RPT-TEST-A',
      gateLetter: 'A',
      name: 'Gate A - Analytics Test Terminal',
      sector: 'North Berth 1-2',
      status: 'open',
      trafficCount: 25
    });

    // Seed Admin
    const adminPasswordHash = await User.hashPassword('AdminRptPass123!');
    adminUser = await User.create({
      name: 'Analytics Chief Admin',
      email: 'admin@test-report.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '9876543219',
      status: 'active'
    });

    // Seed Guard
    const guardPasswordHash = await User.hashPassword('GuardRptPass123!');
    guardUser = await User.create({
      name: 'Officer Analytics Guard',
      email: 'guard@test-report.com',
      passwordHash: guardPasswordHash,
      role: 'guard',
      phone: '9824055660',
      status: 'active'
    });
    guardDoc = await Guard.create({
      userId: guardUser._id,
      badgeNumber: 'PP-SEC-RPT-101',
      name: 'Officer Analytics Guard',
      email: 'guard@test-report.com',
      phone: '9824055660',
      assignedGate: testGate._id,
      assignedGateName: testGate.name,
      status: 'on_duty'
    });
    testGate.assignedGuard = guardDoc._id;
    await testGate.save();

    // Seed Visitor & Client
    const visitorPasswordHash = await User.hashPassword('VisitorRptPass123!');
    visitorUser = await User.create({
      name: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      passwordHash: visitorPasswordHash,
      role: 'visitor',
      phone: '9123456789',
      status: 'active'
    });
    await Client.create({
      userId: visitorUser._id,
      clientId: 'CL-RPT-101',
      name: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      phone: '9123456789',
      company: 'Maersk Line India',
      status: 'active'
    });

    // Seed diverse passes across various statuses for analytics calculations
    const passApproved = await Pass.create({
      passNumber: 'PP-2026-RPT-01',
      visitorName: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      company: 'Maersk Line India',
      passType: 'contractor',
      purpose: 'Hydraulic Service',
      destination: 'Berth 1',
      duration: '1 Day',
      status: 'approved',
      gate: testGate._id,
      gateName: testGate.name
    });

    const passActive = await Pass.create({
      passNumber: 'PP-2026-RPT-02',
      visitorName: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      company: 'Maersk Line India',
      passType: 'visitor',
      purpose: 'Vessel Inspection',
      destination: 'Berth 2',
      status: 'active',
      checkInTime: new Date(Date.now() - 3600000), // Checked in 1 hr ago
      gate: testGate._id,
      gateName: testGate.name
    });

    const passUsed = await Pass.create({
      passNumber: 'PP-2026-RPT-03',
      visitorName: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      company: 'Maersk Line India',
      passType: 'cargo_crew',
      purpose: 'Cargo Offloading',
      destination: 'Berth 3',
      status: 'used',
      checkInTime: new Date(Date.now() - 7200000), // Checked in 2 hrs ago
      checkOutTime: new Date(Date.now() - 1800000), // Checked out 30 mins ago
      gate: testGate._id,
      gateName: testGate.name
    });

    const passPending = await Pass.create({
      passNumber: 'PP-2026-RPT-04',
      visitorName: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      company: 'Maersk Line India',
      passType: 'day_visitor',
      purpose: 'Visitor Harbor Tour',
      destination: 'Pier 1',
      status: 'pending',
      gate: testGate._id,
      gateName: testGate.name
    });

    const passRejected = await Pass.create({
      passNumber: 'PP-2026-RPT-05',
      visitorName: 'Prakash Logistics Lead',
      email: 'prakash@test-report.com',
      company: 'Maersk Line India',
      passType: 'contractor',
      purpose: 'Unregistered Maintenance',
      status: 'rejected',
      rejectReason: 'No safety certificate',
      gate: testGate._id,
      gateName: testGate.name
    });

    // Seed PassVerification audit records
    await PassVerification.create([
      {
        pass: passActive._id,
        passNumber: passActive.passNumber,
        guard: guardDoc._id,
        guardUser: guardUser._id,
        guardName: guardDoc.name,
        gate: testGate._id,
        gateName: testGate.name,
        action: 'check_in',
        timestamp: passActive.checkInTime,
        remarks: 'Report Test Entry'
      },
      {
        pass: passUsed._id,
        passNumber: passUsed.passNumber,
        guard: guardDoc._id,
        guardUser: guardUser._id,
        guardName: guardDoc.name,
        gate: testGate._id,
        gateName: testGate.name,
        action: 'check_in',
        timestamp: passUsed.checkInTime,
        remarks: 'Report Test Entry 2'
      },
      {
        pass: passUsed._id,
        passNumber: passUsed.passNumber,
        guard: guardDoc._id,
        guardUser: guardUser._id,
        guardName: guardDoc.name,
        gate: testGate._id,
        gateName: testGate.name,
        action: 'check_out',
        timestamp: passUsed.checkOutTime,
        remarks: 'Report Test Exit'
      },
      {
        pass: passApproved._id,
        passNumber: passApproved.passNumber,
        guard: guardDoc._id,
        guardUser: guardUser._id,
        guardName: guardDoc.name,
        gate: testGate._id,
        gateName: testGate.name,
        action: 'verified',
        timestamp: new Date(),
        remarks: 'Report Test Verification'
      }
    ]);

    // ----------------------------------------------------
    // Section 1: Authentication & Role Setup
    // ----------------------------------------------------
    console.log('\n--- Section 1: Authentication & Role Setup ---');

    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@test-report.com',
      password: 'AdminRptPass123!'
    });
    assert(adminLoginRes.status === 200, 'Admin can login');
    adminToken = adminLoginRes.body.data.token;

    const guardLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'guard@test-report.com',
      password: 'GuardRptPass123!'
    });
    assert(guardLoginRes.status === 200, 'Guard can login');
    guardToken = guardLoginRes.body.data.token;

    const visitorLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'prakash@test-report.com',
      password: 'VisitorRptPass123!'
    });
    assert(visitorLoginRes.status === 200, 'Visitor can login');
    visitorToken = visitorLoginRes.body.data.token;

    // ----------------------------------------------------
    // Section 2: Security & Role-Based Access Control
    // ----------------------------------------------------
    console.log('\n--- Section 2: Role-Based Access Control on Reports ---');

    // Unauthenticated GET /api/reports/dashboard -> 401
    const unauthRes = await makeRequest('GET', '/api/reports/dashboard');
    assert(unauthRes.status === 401, 'Unauthenticated user cannot view dashboard stats (401)');

    // Visitor attempts to access Admin dashboard -> 403
    const visitorAdminDashRes = await makeRequest('GET', '/api/reports/dashboard/admin', null, visitorToken);
    assert(visitorAdminDashRes.status === 403, 'Visitor cannot access Admin dashboard (403 Forbidden)');

    // Visitor attempts to access Client stats -> 403
    const visitorClientsRes = await makeRequest('GET', '/api/reports/clients/stats', null, visitorToken);
    assert(visitorClientsRes.status === 403, 'Visitor cannot access Client statistics (403 Forbidden)');

    // Visitor attempts to access Audit summary -> 403
    const visitorAuditRes = await makeRequest('GET', '/api/reports/audit/summary', null, visitorToken);
    assert(visitorAuditRes.status === 403, 'Visitor cannot access security audit summary (403 Forbidden)');

    // Guard attempts to access Admin dashboard -> 403
    const guardAdminDashRes = await makeRequest('GET', '/api/reports/dashboard/admin', null, guardToken);
    assert(guardAdminDashRes.status === 403, 'Guard cannot access Admin dashboard (403 Forbidden)');

    // ----------------------------------------------------
    // Section 3: Admin Dashboard Statistics
    // ----------------------------------------------------
    console.log('\n--- Section 3: Admin Dashboard Statistics ---');

    const adminDashRes = await makeRequest('GET', '/api/reports/dashboard/admin', null, adminToken);
    assert(adminDashRes.status === 200, 'Admin can retrieve Admin Dashboard statistics (200 OK)');
    assert(adminDashRes.body.data.metrics.totalPasses >= 5, 'Total passes count accurate');
    assert(adminDashRes.body.data.metrics.pendingRequests >= 1, 'Pending requests count accurate');
    assert(adminDashRes.body.data.metrics.approvedPasses >= 1, 'Approved passes count accurate');
    assert(adminDashRes.body.data.metrics.activeInside >= 1, 'Active inside count accurate');
    assert(adminDashRes.body.data.metrics.usedPasses >= 1, 'Used passes count accurate');
    assert(adminDashRes.body.data.metrics.rejectedPasses >= 1, 'Rejected passes count accurate');
    assert(adminDashRes.body.data.metrics.totalClients >= 1, 'Total clients count accurate');
    assert(adminDashRes.body.data.metrics.totalGuards >= 1, 'Total guards count accurate');
    assert(adminDashRes.body.data.metrics.totalGates >= 1, 'Total gates count accurate');

    // Charts data verification
    assert(
      Array.isArray(adminDashRes.body.data.charts.weeklyPassActivity) &&
        adminDashRes.body.data.charts.weeklyPassActivity.length === 7,
      'Weekly pass activity chart data contains 7 day points'
    );
    assert(
      Array.isArray(adminDashRes.body.data.charts.monthlyClientData) &&
        adminDashRes.body.data.charts.monthlyClientData.length === 7,
      'Monthly client registration chart data contains 7 monthly points'
    );
    assert(
      Array.isArray(adminDashRes.body.data.recentRequests) &&
        adminDashRes.body.data.recentRequests.length > 0,
      'Recent requests list returned for dashboard table'
    );

    // Dynamic role-aware dashboard for Admin
    const roleAwareAdminRes = await makeRequest('GET', '/api/reports/dashboard', null, adminToken);
    assert(roleAwareAdminRes.status === 200, 'Role-aware dashboard returns 200 for Admin');
    assert(roleAwareAdminRes.body.role === 'admin', 'Role-aware dashboard identifies admin role');

    // ----------------------------------------------------
    // Section 4: Guard Dashboard Statistics
    // ----------------------------------------------------
    console.log('\n--- Section 4: Guard Dashboard Statistics ---');

    const guardDashRes = await makeRequest('GET', '/api/reports/dashboard/guard', null, guardToken);
    assert(guardDashRes.status === 200, 'Guard can retrieve Guard Dashboard statistics (200 OK)');
    assert(
      guardDashRes.body.data.guardProfile && guardDashRes.body.data.guardProfile.badgeNumber === 'PP-SEC-RPT-101',
      'Guard profile returned with badge number'
    );
    assert(
      guardDashRes.body.data.guardProfile.assignedGate.gateCode === 'GATE-RPT-TEST-A',
      'Assigned gate context included in guard dashboard'
    );
    assert(
      Array.isArray(guardDashRes.body.data.gates) && guardDashRes.body.data.gates.length > 0,
      'Gates network directory included in guard dashboard'
    );
    assert(
      typeof guardDashRes.body.data.metrics.todayCheckIns === 'number',
      'Today check-ins count available'
    );
    assert(
      typeof guardDashRes.body.data.metrics.todayCheckOuts === 'number',
      'Today check-outs count available'
    );

    // Dynamic role-aware dashboard for Guard
    const roleAwareGuardRes = await makeRequest('GET', '/api/reports/dashboard', null, guardToken);
    assert(roleAwareGuardRes.status === 200, 'Role-aware dashboard returns 200 for Guard');
    assert(roleAwareGuardRes.body.role === 'guard', 'Role-aware dashboard identifies guard role');

    // ----------------------------------------------------
    // Section 5: Pass Statistics & Status Breakdown
    // ----------------------------------------------------
    console.log('\n--- Section 5: Pass Statistics Breakdown ---');

    const passStatsRes = await makeRequest('GET', '/api/reports/passes/stats', null, adminToken);
    assert(passStatsRes.status === 200, 'Pass statistics returns 200 OK');
    assert(passStatsRes.body.data.totalPasses >= 5, 'Total passes count matches');
    assert(typeof passStatsRes.body.data.statusDistribution === 'object', 'Status distribution object returned');
    assert(typeof passStatsRes.body.data.typeDistribution === 'object', 'Pass type distribution object returned');
    assert(typeof passStatsRes.body.data.approvalRate === 'number', 'Approval rate calculated');
    assert(typeof passStatsRes.body.data.rejectionRate === 'number', 'Rejection rate calculated');

    // ----------------------------------------------------
    // Section 6: Client & Visitor Statistics
    // ----------------------------------------------------
    console.log('\n--- Section 6: Client & Visitor Statistics ---');

    const clientStatsRes = await makeRequest('GET', '/api/reports/clients/stats', null, adminToken);
    assert(clientStatsRes.status === 200, 'Client statistics returns 200 OK');
    assert(clientStatsRes.body.data.totalClients >= 1, 'Total clients count matches');
    assert(Array.isArray(clientStatsRes.body.data.frequentVisitors), 'Frequent visitors list returned');
    assert(Array.isArray(clientStatsRes.body.data.topCompanies), 'Top companies list returned');

    // ----------------------------------------------------
    // Section 7: Gate Traffic & Checkpoint Analytics
    // ----------------------------------------------------
    console.log('\n--- Section 7: Gate Traffic & Checkpoint Analytics ---');

    const gateTrafficRes = await makeRequest('GET', '/api/reports/gates/traffic', null, adminToken);
    assert(gateTrafficRes.status === 200, 'Gate traffic report returns 200 OK');
    assert(typeof gateTrafficRes.body.data.totalNetworkTraffic === 'number', 'Total network traffic calculated');
    assert(Array.isArray(gateTrafficRes.body.data.gateReports), 'Gate reports array returned');
    assert(
      gateTrafficRes.body.data.gateReports.some((g) => g.gateCode === 'GATE-RPT-TEST-A'),
      'Gate A included in traffic report with stationed guard details'
    );

    const checkpointStatsRes = await makeRequest('GET', '/api/reports/checkpoints/stats', null, guardToken);
    assert(checkpointStatsRes.status === 200, 'Checkpoint statistics returns 200 OK');
    assert(checkpointStatsRes.body.data.totalCheckIns >= 2, 'Total check-ins count matches');
    assert(checkpointStatsRes.body.data.totalCheckOuts >= 1, 'Total check-outs count matches');
    assert(checkpointStatsRes.body.data.activeInsidePort >= 1, 'Active inside port count matches');
    assert(typeof checkpointStatsRes.body.data.averageStayMinutes === 'number', 'Average stay duration calculated');

    // ----------------------------------------------------
    // Section 8: General Date-Filtered Report Summary
    // ----------------------------------------------------
    console.log('\n--- Section 8: General Date-Filtered Report Summary ---');

    const summaryReportRes = await makeRequest('GET', '/api/reports/summary?status=approved', null, adminToken);
    assert(summaryReportRes.status === 200, 'Report summary with status filter returns 200 OK');
    assert(summaryReportRes.body.summary.approved >= 1, 'Summary approved count matches');
    assert(
      summaryReportRes.body.data.every((p) => p.status === 'approved'),
      'All returned passes match status: approved'
    );

    // ----------------------------------------------------
    // Section 9: Security Audit Analytics & Verification Summary
    // ----------------------------------------------------
    console.log('\n--- Section 9: Security Audit Summary ---');

    const auditSummaryRes = await makeRequest('GET', '/api/reports/audit/summary', null, adminToken);
    assert(auditSummaryRes.status === 200, 'Audit summary returns 200 OK');
    assert(typeof auditSummaryRes.body.data.actionDistribution === 'object', 'Action distribution returned');
    assert(Array.isArray(auditSummaryRes.body.data.topGuards), 'Top guards activity returned');
    assert(Array.isArray(auditSummaryRes.body.data.recentAudits), 'Recent audits list returned');

    // ----------------------------------------------------
    // Section 10: Security & Secret Protection
    // ----------------------------------------------------
    console.log('\n--- Section 10: Security & Secret Protection ---');

    const sampleAudit = auditSummaryRes.body.data.recentAudits[0];
    assert(
      !sampleAudit.guard || sampleAudit.guard.passwordHash === undefined,
      'Audit log populated guard does not expose passwordHash'
    );

    // Cleanup
    await User.deleteMany({ email: /@test-report\.com$/i });
    await Client.deleteMany({ email: /@test-report\.com$/i });
    await Guard.deleteMany({ email: /@test-report\.com$/i });
    await Gate.deleteMany({ gateCode: /^GATE-RPT-TEST-/i });
    await Pass.deleteMany({ email: /@test-report\.com$/i });
    await PassVerification.deleteMany({ remarks: /Report Test/i });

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
