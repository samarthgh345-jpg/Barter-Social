/**
 * Secure bootstrap script to create or promote the first administrator account.
 * Usage:
 *   Set ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD
 *   in server/.env (or pass inline environment variables), then run:
 *     npm run create-admin
 */
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

const run = async () => {
  const name = process.env.ADMIN_BOOTSTRAP_NAME || 'Platform Admin';
  const email = (process.env.ADMIN_BOOTSTRAP_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || '';

  if (!email) {
    console.error('Error: ADMIN_BOOTSTRAP_EMAIL is required.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email }).select('+password');
  if (existing) {
    existing.role = 'admin';
    existing.isSuspended = false;
    existing.suspensionReason = '';
    if (password && password.length >= 12) {
      existing.password = password;
    }
    await existing.save();
    console.log(`Updated existing account "${email}" to role: admin.`);
  } else {
    if (!password || password.length < 12) {
      console.error('Error: ADMIN_BOOTSTRAP_PASSWORD must be at least 12 characters for a new admin account.');
      await disconnectDB();
      process.exit(1);
    }
    await User.create({
      name,
      email,
      password,
      role: 'admin',
    });
    console.log(`Created new admin account: "${email}".`);
  }

  console.log('Reminder: Remove ADMIN_BOOTSTRAP_PASSWORD from production env after setup.');
  await disconnectDB();
};

run().catch(async (err) => {
  console.error('Admin bootstrap failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
