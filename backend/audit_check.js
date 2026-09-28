require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function main() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ppms');
  const admins = await User.find({role:'admin'}).select('email name').limit(3).lean();
  const guards = await User.find({role:'guard'}).select('email name').limit(3).lean();
  const visitors = await User.find({role:'visitor'}).select('email name').limit(3).lean();
  console.log('ADMINS:' + JSON.stringify(admins.map(u=>u.email)));
  console.log('GUARDS:' + JSON.stringify(guards.map(u=>u.email)));
  console.log('VISITORS:' + JSON.stringify(visitors.map(u=>u.email)));
  await mongoose.disconnect();
}
main().catch(e => { console.error(e.message); process.exit(1); });
