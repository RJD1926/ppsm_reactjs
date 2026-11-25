const Gate = require('../models/Gate');
const Guard = require('../models/Guard');

const defaultGates = [
  {
    gateCode: 'GATE-A',
    gateLetter: 'A',
    name: 'Gate A - North Terminal',
    sector: 'Heavy Cargo & Container Berth 1-2',
    status: 'open',
    trafficCount: 42,
    clearanceLevel: 'Level 4 - High Security'
  },
  {
    gateCode: 'GATE-B',
    gateLetter: 'B',
    name: 'Gate B - South Container Hub',
    sector: 'Berth 3-4 Gantry & Container Pier',
    status: 'open',
    trafficCount: 35,
    clearanceLevel: 'Level 3 - Container Logistics'
  },
  {
    gateCode: 'GATE-C',
    gateLetter: 'C',
    name: 'Gate C - East Bulk Cargo Pier',
    sector: 'Berth 5-6 Liquid & Dry Bulk Pier',
    status: 'open',
    trafficCount: 28,
    clearanceLevel: 'Level 4 - Hazardous Cargo'
  },
  {
    gateCode: 'GATE-D',
    gateLetter: 'D',
    name: 'Gate D - West Customs & Agent Gate',
    sector: 'Port Administration & Customs Clearance',
    status: 'open',
    trafficCount: 56,
    clearanceLevel: 'Level 5 - Maximum Maritime Clearance'
  }
];

const User = require('../models/User');

const seedDefaults = async () => {
  try {
    let gateA = null;

    for (const g of defaultGates) {
      let existingGate = await Gate.findOne({ gateCode: g.gateCode });
      if (!existingGate) {
        existingGate = await Gate.create(g);
      }
      if (g.gateCode === 'GATE-A') {
        gateA = existingGate;
      }
    }

    // 1. Ensure Admin user exists
    let adminUser = await User.findOne({ email: 'admin@portpass.port' });
    if (!adminUser) {
      const passwordHash = await User.hashPassword('Admin123!');
      adminUser = await User.create({
        name: 'PortPass Administrator',
        email: 'admin@portpass.port',
        passwordHash,
        role: 'admin',
        status: 'active'
      });
    }

    // 2. Ensure Guard Arjun user exists
    let guardArjunUser = await User.findOne({ email: 'guard.arjun@portpass.port' });
    if (!guardArjunUser) {
      const passwordHash = await User.hashPassword('Guard123!');
      guardArjunUser = await User.create({
        name: 'Officer Arjun Rathod',
        email: 'guard.arjun@portpass.port',
        passwordHash,
        role: 'guard',
        phone: '+91 98240 55667',
        status: 'active'
      });
    }

    // 3. Ensure generic Guard user exists (for guard@portpass.port alias)
    let genericGuardUser = await User.findOne({ email: 'guard@portpass.port' });
    if (!genericGuardUser) {
      const passwordHash = await User.hashPassword('Guard123!');
      genericGuardUser = await User.create({
        name: 'Security Guard Officer',
        email: 'guard@portpass.port',
        passwordHash,
        role: 'guard',
        phone: '+91 98240 55667',
        status: 'active'
      });
    }

    // 4. Ensure Guard Arjun profile exists and is linked to Gate A
    if (gateA) {
      let guardArjun = await Guard.findOne({ email: 'guard.arjun@portpass.port' });
      if (!guardArjun) {
        guardArjun = await Guard.create({
          userId: guardArjunUser._id,
          name: 'Officer Arjun Rathod',
          email: 'guard.arjun@portpass.port',
          phone: '+91 98240 55667',
          badgeNumber: 'PP-SEC-101',
          assignedGate: gateA._id,
          assignedGateName: gateA.name,
          assignedGateCode: 'GATE-A',
          status: 'on_duty',
          shift: 'day',
          shiftDisplay: 'Day Shift (06:00 - 18:00)',
          clearanceLevel: 'Level 4 - High Security'
        });
      } else {
        guardArjun.userId = guardArjunUser._id;
        guardArjun.assignedGate = gateA._id;
        guardArjun.assignedGateName = gateA.name;
        guardArjun.status = 'on_duty';
        await guardArjun.save();
      }

      // Ensure generic guard profile exists
      let genericGuard = await Guard.findOne({ email: 'guard@portpass.port' });
      if (!genericGuard) {
        await Guard.create({
          userId: genericGuardUser._id,
          name: 'Security Guard Officer',
          email: 'guard@portpass.port',
          phone: '+91 98240 55667',
          badgeNumber: 'G-1002',
          assignedGate: gateA._id,
          assignedGateName: gateA.name,
          assignedGateCode: 'GATE-A',
          status: 'on_duty',
          shift: 'day',
          shiftDisplay: 'Day Shift (06:00 - 18:00)',
          clearanceLevel: 'Level 4 - High Security'
        });
      }

      if (!gateA.assignedGuard || String(gateA.assignedGuard) !== String(guardArjun._id)) {
        gateA.assignedGuard = guardArjun._id;
        await gateA.save();
      }
    }
  } catch (error) {
    console.warn('Auto-seed default users/gates notice:', error.message);
  }
};

module.exports = seedDefaults;
