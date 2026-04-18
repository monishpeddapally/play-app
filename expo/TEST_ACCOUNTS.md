# Test Account for App Store Review

Play is a cricket matchmaking app that uses **phone number + OTP** for sign-in
(no email / password). To allow App Review to evaluate the full authenticated
experience, we provide a demo phone number with a fixed OTP below.

## Demo account

- **Phone number:** `+1 555 012 0000`
- **OTP code:** `123456`
- **Pre-populated profile:** "Demo Reviewer", All-Rounder, intermediate skill
- **Pre-populated matches:** 3 upcoming matches and 2 past matches in the
  Seattle / Bellevue area to demonstrate the Home, Activity, and Match Detail
  screens.

> This demo number is whitelisted in Supabase Auth. The OTP is hard-coded for
> this number only and does not apply to real user phone numbers.

## What to test

1. **Sign in**
   - Open the app → Home is browsable as guest
   - Tap any match → "Request to Join" prompts sign-in
   - Enter the demo phone number → receive OTP → enter `123456` → land on Home
2. **Host a match**
   - Tap "Host a Game" → pick format, venue, date, time → create
3. **Join a match**
   - Tap any match you don't own → "Request to Join" → add optional message → submit
4. **Profile & cricket stats**
   - Profile tab → view stats, edit name, pick avatar
   - "Complete Cricket Profile" → 5-step role / batting / bowling wizard
5. **Friends**
   - Friends tab → search by name → send friend request → accept on other side
6. **Delete account**
   - Profile → Settings → Delete Account (fully erases all user data)

## Notes for reviewers

- The app is **free**. No in-app purchases, no subscriptions.
- All communication between players stays inside the app — no external
  services, no payment processing.
- Location permission is only used to sort nearby matches. Declining is
  supported; the app falls back to chronological ordering.
- Calendar permission is only requested when the user taps "Add to Calendar"
  on a match detail screen.

For any issues during review, contact `monish11062002@gmail.com`.
