const mongoose = require('mongoose');
const User = require('./models/User');
const Guard = require('./models/Guard');
require('dotenv').config();

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ppms');
  const adminPass = await User.hashPassword('Admin123!');
  let admin = await User.findOne({ email: 'admin@portpass.port' });
  if (!admin) {
    admin = await User.create({ name: 'Admin', email: 'admin@portpass.port', passwordHash: adminPass, role: 'admin' });
  }

  const guardPass = await User.hashPassword('Guard123!');
  let guard = await User.findOne({ email: 'guard.arjun@portpass.port' });
  if (!guard) {
    guard = await User.create({ name: 'Guard Arjun', email: 'guard.arjun@portpass.port', passwordHash: guardPass, role: 'guard' });
    await Guard.create({ userId: guard._id, badgeNumber: 'G-1001', assignedGate: 'Gate A', status: 'active' });
  }
  console.log('Seeded admin and guard');
  process.exit(0);
}
seed().catch(console.error);
