-- Set monish user as super_admin
UPDATE users
SET role = 'super_admin'
WHERE email = 'monish.warrier@gmail.com';
