process.env.NODE_ENV = 'test';
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: __dirname + '/.env' });

const connectDB = require('./config/db');
const {
  User,
  Client,
  Guard,
  Gate,
  Pass,
  PassVerification
} = require('./models');

async function runModelTests() {
  console.log('=== STARTING PPMS MONGOOSE DATA MODEL TESTS (backend/) ===\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Connect to Database
    await connectDB();
    assert(mongoose.connection.readyState === 1, '1. MongoDB connected successfully with Mongoose');

    // Clean any previous test artifacts
    await User.deleteMany({ email: /@model-test-backend\.com$/ });
    await Client.deleteMany({ email: /@model-test-backend\.com$/ });
    await Guard.deleteMany({ badgeNumber: /^TEST-BK-GRD-/ });
    await Gate.deleteMany({ gateCode: /^TEST-BK-GATE-/ });
    await Pass.deleteMany({ passNumber: /^PP-BK-TEST-/ });
    await PassVerification.deleteMany({ passNumber: /^PP-BK-TEST-/ });

    // 2. Test User Model & Password Hashing
    const passwordHash = await User.hashPassword('SecretPass123!');
    const testAdmin = await User.create({
      name: 'Test Administrator',
      email: 'admin@model-test-backend.com',
      passwordHash,
      role: 'admin',
      phone: '9988776655',
      status: 'active'
    });
    assert(testAdmin._id && testAdmin.role === 'admin', '2. Admin User created successfully');

    const adminQuery = await User.findById(testAdmin._id);
    assert(adminQuery.passwordHash === undefined, '3. User model excludes passwordHash by default');
    assert(JSON.parse(JSON.stringify(testAdmin)).passwordHash === undefined, '4. User toJSON strips passwordHash');

    const testVisitorUser = await User.create({
      name: 'Test Visitor User',
      email: 'visitor@model-test-backend.com',
      passwordHash: await User.hashPassword('VisitorPass123!'),
      role: 'visitor',
      phone: '9876543210'
    });
    assert(testVisitorUser._id && testVisitorUser.role === 'visitor', '5. Visitor User created successfully');

    // 3. Test Client Model & Relationship with User
    const testClient = await Client.create({
      userId: testVisitorUser._id,
      clientId: 'C-BK-101',
      name: 'Test Visitor User',
      company: 'Maersk Logistics Marine',
      email: 'visitor@model-test-backend.com',
      phone: '9876543210',
      designation: 'Cargo Inspector',
      gender: 'male',
      idProofType: 'aadhaar',
      idProofNumber: '123456789012',
      address: 'Berth 1 Marine Quarters'
    });
    assert(testClient._id && testClient.userId.equals(testVisitorUser._id), '6. Client model successfully references User model');

    // 4. Test Gate Model
    const testGate = await Gate.create({
      gateCode: 'TEST-BK-GATE-A',
      gateLetter: 'A',
      name: 'Gate A - North Terminal Test',
      sector: 'Heavy Cargo Berth 1-2',
      status: 'open',
      clearanceLevel: 'Level 4 - High Security',
      trafficCount: 10
    });
    assert(testGate._id && testGate.gateCode === 'TEST-BK-GATE-A', '7. Gate model created with unique gateCode and status');

    // 5. Test Guard Model & Relationship with User and Gate
    const testGuardUser = await User.create({
      name: 'Officer Test Guard',
      email: 'guard@model-test-backend.com',
      passwordHash: await User.hashPassword('GuardPass123!'),
      role: 'guard',
      phone: '9123456780'
    });

    const testGuard = await Guard.create({
      userId: testGuardUser._id,
      badgeNumber: 'TEST-BK-GRD-101',
      name: 'Officer Test Guard',
      email: 'guard@model-test-backend.com',
      phone: '9123456780',
      assignedGate: testGate._id,
      assignedGateName: testGate.name,
      shift: 'day',
      status: 'on_duty'
    });
    assert(
      testGuard._id &&
        testGuard.userId.equals(testGuardUser._id) &&
        testGuard.assignedGate.equals(testGate._id),
      '8. Guard model successfully references both User and Gate'
    );

    // 6. Test Pass Model & Relationships (Client, User, Gate, Approver)
    const testPass = await Pass.create({
      passNumber: 'PP-BK-TEST-9001',
      client: testClient._id,
      user: testVisitorUser._id,
      visitorName: testClient.name,
      email: testClient.email,
      phone: testClient.phone,
      company: testClient.company,
      passType: 'contractor',
      purpose: 'Crane Hydraulic Inspection',
      destination: 'Berth 1 - Gantry Way',
      duration: '1 Day',
      vehicleNumber: 'GJ-06-TEST-99',
      status: 'approved',
      gate: testGate._id,
      gateName: testGate.name,
      approvedBy: testAdmin._id,
      authorizedByNote: 'Authorized by Admin Test Administrator'
    });
    assert(
      testPass._id &&
        testPass.client.equals(testClient._id) &&
        testPass.user.equals(testVisitorUser._id) &&
        testPass.approvedBy.equals(testAdmin._id) &&
        testPass.gate.equals(testGate._id),
      '9. Pass model successfully references Client, User, Gate, and Admin Approver'
    );

    // 7. Test PassVerification / CheckHistory Model
    const checkInEvent = await PassVerification.create({
      pass: testPass._id,
      passNumber: testPass.passNumber,
      guard: testGuard._id,
      guardUser: testGuardUser._id,
      guardName: testGuard.name,
      gate: testGate._id,
      gateName: testGate.name,
      action: 'check_in',
      remarks: 'Gate entry clearance verified with government photo ID scan',
      vehicleNumber: 'GJ-06-TEST-99'
    });
    assert(
      checkInEvent._id &&
        checkInEvent.pass.equals(testPass._id) &&
        checkInEvent.guard.equals(testGuard._id) &&
        checkInEvent.gate.equals(testGate._id) &&
        checkInEvent.action === 'check_in',
      '10. PassVerification model records check-in event with Pass, Guard, and Gate references'
    );

    const checkOutEvent = await PassVerification.create({
      pass: testPass._id,
      passNumber: testPass.passNumber,
      guard: testGuard._id,
      guardUser: testGuardUser._id,
      guardName: testGuard.name,
      gate: testGate._id,
      gateName: testGate.name,
      action: 'check_out',
      remarks: 'Departure logged at Gate A'
    });
    assert(
      checkOutEvent._id && checkOutEvent.action === 'check_out',
      '11. PassVerification model records check-out event'
    );

    // 8. Test Mongoose Population
    const populatedPass = await Pass.findById(testPass._id)
      .populate('client', 'name company clientId')
      .populate('user', 'email role')
      .populate('approvedBy', 'name email role')
      .populate('gate', 'gateCode name');

    assert(
      populatedPass.client.name === 'Test Visitor User' &&
        populatedPass.user.role === 'visitor' &&
        populatedPass.approvedBy.role === 'admin' &&
        populatedPass.gate.gateCode === 'TEST-BK-GATE-A',
      '12. Population across Pass -> Client, User, Approver, and Gate works correctly'
    );

    // 9. Validation Tests: Enum Rejections
    let invalidRoleFailed = false;
    try {
      await User.create({
        name: 'Invalid Role User',
        email: 'invalid-role@model-test-backend.com',
        passwordHash: 'dummyhash',
        role: 'super_boss'
      });
    } catch (e) {
      invalidRoleFailed = true;
    }
    assert(invalidRoleFailed, '13. User model rejects invalid role enum value');

    let invalidStatusFailed = false;
    try {
      await Pass.create({
        passNumber: 'PP-BK-TEST-INVALID',
        visitorName: 'Jane',
        purpose: 'Visit',
        status: 'flying'
      });
    } catch (e) {
      invalidStatusFailed = true;
    }
    assert(invalidStatusFailed, '14. Pass model rejects invalid status enum value');

    // 10. Validation Tests: Required Fields
    let missingPurposeFailed = false;
    try {
      await Pass.create({
        passNumber: 'PP-BK-TEST-NO-PURPOSE',
        visitorName: 'Jane'
      });
    } catch (e) {
      missingPurposeFailed = true;
    }
    assert(missingPurposeFailed, '15. Pass model enforces required purpose field');

    // 11. Validation Tests: Duplicate Unique Field Rejection
    let duplicateGateCodeFailed = false;
    try {
      await Gate.create({
        gateCode: 'TEST-BK-GATE-A', // duplicate
        gateLetter: 'A',
        name: 'Gate A Duplicate'
      });
    } catch (e) {
      duplicateGateCodeFailed = true;
    }
    assert(duplicateGateCodeFailed, '16. Gate model enforces unique gateCode constraint');

    let duplicatePassNumFailed = false;
    try {
      await Pass.create({
        passNumber: 'PP-BK-TEST-9001', // duplicate
        visitorName: 'Another Visitor',
        purpose: 'Inspection'
      });
    } catch (e) {
      duplicatePassNumFailed = true;
    }
    assert(duplicatePassNumFailed, '17. Pass model enforces unique passNumber constraint');

    // Clean up test records
    await User.deleteMany({ email: /@model-test-backend\.com$/ });
    await Client.deleteMany({ email: /@model-test-backend\.com$/ });
    await Guard.deleteMany({ badgeNumber: /^TEST-BK-GRD-/ });
    await Gate.deleteMany({ gateCode: /^TEST-BK-GATE-/ });
    await Pass.deleteMany({ passNumber: /^PP-BK-TEST-/ });
    await PassVerification.deleteMany({ passNumber: /^PP-BK-TEST-/ });

    console.log(`\n=== MODEL TESTS SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
    await mongoose.connection.close();
    process.exit(failed === 0 ? 0 : 1);
  } catch (err) {
    console.error('Model test execution error:', err);
    await mongoose.connection.close();
    process.exit(1);
  }
}

runModelTests();
