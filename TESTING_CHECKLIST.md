# Play — Manual QA Checklist

Run this on a real iPhone with a TestFlight build before every App Store submission.
Expected time: **~45 minutes** for a full pass.

## Before you start

- [ ] Build is installed via TestFlight (not Expo Go — Sentry + native code only work in real builds)
- [ ] Airplane mode is **off**, phone has real cell/wifi network
- [ ] You have a second device or a friend to test 2-user flows (join / approve / friend requests)
- [ ] Sentry dashboard is open in another tab so you can watch for errors in real time
- [ ] `cd expo && npm run test:smoke` passed locally first

If anything below fails, **do not submit**. File a fix and re-run the checklist.

---

## 1. Cold launch & first-run (3 min)

- [ ] App opens from the home screen in < 3 seconds
- [ ] Splash screen displays the Play logo, then fades — no white flash
- [ ] If not signed in, lands on the Home screen in browse mode (no blocker)
- [ ] Scrolling the Home list doesn't crash or stall
- [ ] No Sentry errors appear in the dashboard during launch

## 2. Sign up + onboarding (5 min)

- [ ] Tap "Sign in" or a gated action (e.g., create game) → auth modal appears
- [ ] Enter a **real** phone number → tap Send Code → SMS arrives within 30s
- [ ] Enter wrong OTP → shows error, allows retry
- [ ] Enter correct OTP → navigates to onboarding
- [ ] Onboarding is **1 step only** (name + primary role) — if you see multiple screens, something regressed
- [ ] Submit onboarding → lands on Home with your profile populated
- [ ] Pull-to-refresh on Home works

## 3. Deferred auth (Request-to-Join preservation) (3 min)

- [ ] Sign out via Settings
- [ ] On Home, tap **Request to Join** on any game → auth modal appears
- [ ] Complete phone OTP + onboarding
- [ ] After login, you should **automatically land on that game's detail page** with the join sheet open (intent preserved)
- [ ] If you end up back on Home instead, **this is a regression** — flag and fix

## 4. Home screen (4 min)

- [ ] Default filter chip is **"This Week"** (highlighted)
- [ ] Filter chips scroll horizontally without clipping
- [ ] Tapping "All", "Today", "This Week", "Near Me" updates the list
- [ ] If you have a match today, a **"Today's match" banner** appears at the top
- [ ] Tapping the banner opens that game's detail
- [ ] Each game card shows: sport format, venue, date/time, host, skill level, spots
- [ ] Empty state (e.g., when filter returns 0) shows a helpful message, not a blank screen

## 5. Create game (6 min)

- [ ] Tap + → Create Game screen opens
- [ ] **Repeat last match** button appears at the top if you've hosted before
  - [ ] Tap it → form prefills with your last game's values
- [ ] Venue field: type 3+ characters → PNW venue autocomplete appears
- [ ] Select a venue → name + address auto-fill
- [ ] Date picker wheel scrolls smoothly (no jank)
- [ ] Toggle **Open join** vs **Approval required** — both visible and labeled
- [ ] Skill level picker shows Beginner / Intermediate / Advanced (no "All")
- [ ] Submit with valid data → returns to Home, new game appears at top
- [ ] Submit with missing required field → shows inline validation error, doesn't crash

## 6. Game detail — as host (5 min)

On a game **you created**:
- [ ] Hero shows format + overs + team sizes correctly
- [ ] Ball type badge shows if set (otherwise hidden, not "undefined")
- [ ] Countdown pill shows correct time-until
- [ ] **Squad section** lists confirmed players with avatars, role, batting position
- [ ] **Pending requests** section shows incoming requests
- [ ] Approve a request → player moves to Squad; request disappears
- [ ] Reject a request → request disappears without adding
- [ ] Share button opens system share sheet with a valid link
- [ ] Edit button (if present) opens edit form

## 7. Game detail — as joiner (5 min)

On a game **someone else created** (use your second device):
- [ ] Join / Request to Join button appears
- [ ] If Open-join: tap Join → immediately added to Squad
- [ ] If Approval-required: tap Request → sheet opens with **pre-filled message** from your cricket profile (role, batting, bowling)
- [ ] Send request → button changes to "Request sent" and is disabled
- [ ] Host approves on other device → your button changes to "Joined"
- [ ] On the Squad list, other players show **"Add friend"** buttons
  - [ ] Tap one → button changes to "Requested"
  - [ ] Once they accept (on their device), it changes to "Friends"

## 8. Match day: arrival status (3 min)

On a game happening **today**:
- [ ] **"Your status"** chip row is visible on the detail screen
- [ ] Chips: On my way / Running late / Can't make it
- [ ] Tap one → chip highlights and persists after backgrounding the app
- [ ] Other players' statuses appear inline next to their names in the Squad list
- [ ] If you tap "Can't make it", host gets a prompt to **Find a replacement** (check their device)

## 9. Post-match (5 min)

On a game whose **end_time has passed**:
- [ ] Detail screen shows a bottom CTA: **"Enter Result"** (host) or **"Review Match"** (joiner)
- [ ] As joiner, Review Match opens the post-match modal
  - [ ] **"Did you play?"** Yes / No
  - [ ] If Yes → shows **single MVP vote** (one teammate)
  - [ ] Submit → returns to detail, vote is recorded
- [ ] As host, Enter Result opens the same modal plus **scorecard**
  - [ ] Team A runs, Team B runs — numeric keypad, accepts only digits
  - [ ] Winner picker: Team A / Team B / Tie
  - [ ] Optional result notes
  - [ ] Submit → game status transitions to `completed`, detail screen now shows scorecard
- [ ] Scorecard displays: "Team A 120 — Team B 115 · Team A won"

## 10. Friends + Profile (3 min)

- [ ] Friends tab shows accepted friends + incoming requests
- [ ] Accept a request → friend moves to the list
- [ ] Tap a friend → opens their profile with stats
- [ ] My profile shows: total karma, games played, primary role, reliability score
- [ ] Edit profile → changes persist after save

## 11. Settings + Delete account (2 min)

- [ ] Settings shows a prominent **Danger Zone** section
- [ ] Tap Delete Account → confirm dialog lists what will be deleted
- [ ] Confirm → you're signed out, app returns to browse mode
- [ ] Try to sign in with the same phone → **new onboarding** (old data gone)

**Important**: run delete-account on a throwaway account, not your real one. Re-create it afterward if needed.

## 12. Offline / flaky network (3 min)

- [ ] Enable Airplane mode → Home shows cached data, no crash
- [ ] Try to Create Game offline → shows network error, doesn't silently fail
- [ ] Re-enable network → pull to refresh → everything resyncs
- [ ] Kill the app mid-action (swipe up) → reopen → no corrupted state

## 13. Crash reporting

- [ ] In Sentry dashboard → Issues → confirm the session shows up
- [ ] Optional: add a deliberate crash in a dev build (`throw new Error('sentry test')`) and confirm it reaches Sentry within 1 minute, then remove before submitting

---

## Sign-off

- [ ] All sections above pass
- [ ] `npm run typecheck` → 0 errors
- [ ] `npm run test:smoke` → 16/16 passed
- [ ] Sentry integrated and receiving events
- [ ] Privacy policy URL live: https://play-cricket-privacy.vercel.app/privacy
- [ ] Version + buildNumber bumped in `app.json`
- [ ] "What's New" release notes drafted in App Store Connect

If everything above is ticked, you're clear to `eas submit`.
