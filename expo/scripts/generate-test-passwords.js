// Generate bcrypt password hashes for test accounts
// Run with: node scripts/generate-test-passwords.js

const bcrypt = require('bcryptjs');

const testAccounts = [
  {
    email: 'testuser@playapp.com',
    password: 'TestUser2025!',
    role: 'end_user'
  },
  {
    email: 'venueowner@playapp.com',
    password: 'VenueOwner2025!',
    role: 'venue_owner'
  },
  {
    email: 'admin@playapp.com',
    password: 'SuperAdmin2025!',
    role: 'super_admin'
  }
];

async function generateHashes() {
  console.log('Generating bcrypt password hashes for test accounts...\n');

  for (const account of testAccounts) {
    const hash = await bcrypt.hash(account.password, 10);
    console.log(`${account.role.toUpperCase()}`);
    console.log(`Email: ${account.email}`);
    console.log(`Password: ${account.password}`);
    console.log(`Hash: ${hash}`);
    console.log('---\n');
  }

  console.log('Copy these hashes into supabase/migrations/20251229000001_create_test_accounts.sql');
  console.log('Replace "$2a$10$YourHashedPasswordHere" with the appropriate hash for each user.');
}

generateHashes().catch(console.error);
