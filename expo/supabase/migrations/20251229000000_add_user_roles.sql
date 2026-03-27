-- Add role column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'end_user';

-- Create enum-like constraint for roles
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('end_user', 'venue_owner', 'super_admin'));

-- Add index on role for faster queries
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Update existing users to have end_user role
UPDATE users SET role = 'end_user' WHERE role IS NULL;
