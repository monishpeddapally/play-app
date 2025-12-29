# Test Accounts for App Store Review

This document contains test account credentials for reviewing the Play app. These accounts demonstrate different user roles and features.

## Test Accounts

### 1. End User Account (Standard Player)
This account demonstrates the basic user experience - browsing venues and booking time slots.

- **Email:** `testuser@playapp.com`
- **Password:** `TestUser2025!`
- **Phone:** N/A (email login)
- **Role:** End User
- **Features to Test:**
  - Browse available venues
  - View venue details and time slots
  - Book pickleball court time slots
  - View booking history in "My Bookings"
  - Update profile and stats
  - Delete account functionality

### 2. Venue Owner Account
This account demonstrates venue management capabilities for venue owners.

- **Email:** `venueowner@playapp.com`
- **Password:** `VenueOwner2025!`
- **Phone:** N/A (email login)
- **Role:** Venue Owner
- **Features to Test:**
  - All end user features (booking, browsing)
  - "Manage Slots" option in Profile menu
  - Select owned venues
  - Add/delete time slots for specific dates
  - Toggle slot availability (available/unavailable)
  - View all time slots for owned venues

### 3. Super Admin Account
This account demonstrates administrative capabilities for managing all venues system-wide.

- **Email:** `admin@playapp.com`
- **Password:** `SuperAdmin2025!`
- **Phone:** N/A (email login)
- **Role:** Super Admin
- **Features to Test:**
  - All end user features (booking, browsing)
  - "Manage All Venues" option in Profile menu
  - View all venues in the system
  - Delete any venue (with cascading slot deletion)
  - View venue details including owner information

## Pre-populated Test Data

The test accounts above have been pre-configured with:

- **Test Venues:** Several pickleball venues in different locations
- **Test Slots:** Available time slots for the next 7 days
- **Test Bookings:** Sample booking history for the end user account
- **Test Payment Methods:** Stripe test mode is configured (no real charges)

## Payment Testing

The app uses Stripe in test mode. To test payment functionality:

- Use test card: `4242 4242 4242 4242`
- Any future expiry date (e.g., 12/28)
- Any 3-digit CVC (e.g., 123)
- Any 5-digit ZIP code (e.g., 12345)

**Note:** No real charges will be processed. All payments are in Stripe test mode.

## Important Notes

1. **Account Deletion:** All accounts support account deletion via Profile > Delete Account. This permanently removes user data, bookings, and owned venues.

2. **Email Verification:** Test accounts are pre-verified and ready to use immediately.

3. **Support Contact:** support@playapp.com (displayed in Help & Support section)

4. **Privacy Policy:** Available at [privacy policy URL - will be added when hosted]

5. **No Beta Features:** All features are production-ready. No "coming soon" or "beta" labels.

## Testing Flow Recommendations

### For End User Role:
1. Sign in with testuser@playapp.com
2. Browse the Home tab to see available venues
3. Tap on a venue to view details and time slots
4. Book a time slot (use test card 4242 4242 4242 4242)
5. Check "Bookings" tab to see confirmed booking
6. Go to "Profile" tab to view stats and account options
7. Test account deletion (optional - creates new test user if deleted)

### For Venue Owner Role:
1. Sign in with venueowner@playapp.com
2. Go to Profile tab
3. Tap "Manage Slots" menu item
4. Select one of your owned venues
5. Select today's date or future date
6. Add new time slots using "Add Slot" button
7. Toggle slot availability (tap Available/Unavailable badge)
8. Delete a slot using trash icon
9. Test booking flow as regular user

### For Super Admin Role:
1. Sign in with admin@playapp.com
2. Go to Profile tab
3. Tap "Manage All Venues" menu item
4. View all venues in the system
5. Tap on a venue to see details
6. Test venue deletion (optional - removes venue and all slots)
7. Verify cascading deletion works properly

## Technical Details

- **Platform:** iOS (iPhone only, no iPad support)
- **Minimum iOS Version:** iOS 14.0+
- **Authentication:** Email/password, Google OAuth, Phone (SMS)
- **Database:** Supabase (PostgreSQL)
- **Payments:** Stripe (test mode)
- **Backend:** Supabase Edge Functions (serverless)

## Contact for Review Issues

If you encounter any issues during review:
- Email: support@playapp.com
- Response time: Within 24 hours

---

**Generated:** December 29, 2025
**App Version:** 1.0.0
**Build Number:** 13
