# Play — App Store Deployment Guide

End-to-end process for shipping an update to the App Store. Follow top-to-bottom;
each phase gates the next. Total wall-clock: ~1 hour of active work, plus Apple
review (usually 24–48 hours).

## Current state

- **Bundle ID**: `app.monish.play`
- **App Store Connect ID**: `6756867220`
- **Apple Team ID**: `3TLYBU5CR5`
- **Submission email**: `monish11062002@gmail.com`
- **Privacy policy**: https://play-cricket-privacy.vercel.app/privacy
- **Crash reporting**: Sentry (project set up, DSN in `eas.json`)
- **Supabase project**: `oujjhnxozcxpevmuogfv` (us-west-2)

---

## Phase 1 — Pre-flight checks (10 min)

From inside `expo/`:

```bash
# 1. Pull latest, make sure nothing's dirty
git status
git pull origin main

# 2. Deps up to date
npm install --legacy-peer-deps

# 3. TypeScript clean
npm run typecheck
# → must print nothing

# 4. Supabase smoke test against prod
export EXPO_PUBLIC_SUPABASE_URL=https://oujjhnxozcxpevmuogfv.supabase.co
export EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key from eas.json>
npm run test:smoke
# → must print "16/16 passed"
```

If any of these fail, **stop and fix before continuing**.

---

## Phase 2 — Bump version (2 min)

Edit `expo/app.json`:

```jsonc
{
  "expo": {
    "version": "1.0.1",           // ← bump patch for bug-fix releases, minor for features
    "ios": {
      "buildNumber": "16"         // ← increment by 1, must be unique per upload
    }
  }
}
```

### Versioning rules
- `version` — user-visible ("What's New" list groups by this). Follow semver.
- `buildNumber` — Apple-internal. **Must strictly increase.** If you upload two
  builds with the same number, the second is rejected. Just increment by 1.
- Bump `version` only when user-visible changes ship. Patch-only builds can
  reuse the version but must bump `buildNumber`.

```bash
git add expo/app.json
git commit -m "Bump to 1.0.1 (build 16)"
git push origin main
```

---

## Phase 3 — Build with EAS (20–30 min, mostly waiting)

```bash
cd expo

# If not already logged in:
npx eas login

# Production build for App Store
npx eas build --platform ios --profile production

# This will:
#   1. Upload your project to EAS Build
#   2. Compile on Apple Silicon cloud machine
#   3. Sign with your distribution cert
#   4. Produce a .ipa ready for App Store
# Typical time: 15–25 minutes
```

Watch the build progress in the terminal or at https://expo.dev/accounts/<you>/projects/appplay/builds

When it succeeds, you'll see a URL to the artifact. Keep this tab open — you'll need it for TestFlight.

### If build fails
Common causes:
- **Code signing**: expired cert → run `npx eas credentials` and let EAS regenerate
- **Missing entitlement**: check `app.json` → `ios.entitlements`
- **Native module crash**: usually means a dep is incompatible with New Architecture. Check the build log.

---

## Phase 4 — Submit to TestFlight (5 min + 10–30 min Apple processing)

```bash
npx eas submit --platform ios --latest
```

This uploads the latest successful production build to App Store Connect.

After upload:
1. Open [App Store Connect](https://appstoreconnect.apple.com) → your app → **TestFlight**
2. New build appears with status **"Processing"** (10–30 min)
3. Once ready, it moves to **"Ready to Submit"** or requires compliance info
4. If asked **"Uses encryption?"** → answer **No** (already set via `ITSAppUsesNonExemptEncryption: false`)
5. Add to **Internal Testing** group → installs on your phone via TestFlight app within minutes

---

## Phase 5 — Device QA (45 min)

1. Install the TestFlight build on your real iPhone
2. Open `TESTING_CHECKLIST.md` and tick through every item
3. Watch the [Sentry dashboard](https://sentry.io) live while testing — any error that lands there = fix-before-ship
4. If anything fails: fix → commit → back to Phase 3 with a new build number

**Do not skip this phase on an update.** Updates can break existing users' data or flows in ways that fresh installs never show.

---

## Phase 6 — Submit for App Store review (10 min)

Once TestFlight build has been device-QA'd:

1. App Store Connect → **App Store** tab → **+ Version** → enter the new version number (e.g., `1.0.1`)
2. Fill out the version page:

### What's New in This Version
This is the release notes field users see in the App Store update banner. Keep it under 4 short bullets.

Template for this update:

```
• Scorecards: hosts can now record match results with Team A/B runs and winner
• Smarter home feed: default "This Week" filter shows upcoming matches near you
• Faster signup: 1-step onboarding, then straight to finding games
• Match-day status: let your squad know when you're on your way
• Improved request handling: pending joins auto-expire after 24h
```

### Build
Select the TestFlight build you just uploaded (1.0.1 #16).

### App Review Information
- **Contact**: monish11062002@gmail.com
- **Demo account**: check the existing review notes — phone `+15550000001`, OTP `123456`
- **Notes**: mention any new permissions, or features reviewers need to test

### Version Release
- **Automatic**: ships the moment Apple approves
- **Manual**: you get a notification to tap "Release" when approved
- Pick **Manual** for updates so you can delay release if you spot a post-approval bug

3. Scroll to top → click **Add for Review** → **Submit to App Review**

---

## Phase 7 — Monitor review (24–48 hours)

- Status starts **Waiting for Review** → **In Review** (~2–4 hours) → **Pending Developer Release** (approved) or **Metadata Rejected** / **Rejected**
- If rejected, the **Resolution Center** inside App Store Connect shows Apple's note. Reply there with a fix plan or re-submit with changes.
- Most common rejection reasons for updates:
  - **Guideline 5.1.1** (privacy policy out of date or URL broken) → check https://play-cricket-privacy.vercel.app/privacy returns 200
  - **Guideline 2.1** (crashes on reviewer's device) → run `TESTING_CHECKLIST.md` more thoroughly
  - **Guideline 2.3.10** (screenshots don't match current build) → update screenshots if UI changed

---

## Phase 8 — Release (2 min)

Once approved:

1. App Store Connect → your app → **Release This Version** button
2. Takes 30–60 min to propagate across all App Store regions
3. Open the App Store app on any device → search "Play" → should see the new version within an hour

### Post-release checks
- [ ] [Sentry dashboard](https://sentry.io) — watch for spike in new-version errors for 24h
- [ ] App Store Connect → **Analytics** — check install + session trends
- [ ] Reply to new reviews that come in

---

## Rollback plan

You **cannot unship** a version once released — Apple doesn't allow rollback. Options if something goes wrong:

1. **Remove from sale** — temporarily takes the app offline (harsh but stops the bleeding). App Store Connect → Pricing and Availability → Remove from Sale.
2. **Expedited review** — submit a fix, then request expedited review at https://developer.apple.com/contact/app-store/?topic=expedite . Approval usually comes within a few hours for legit critical bugs.
3. **Kill switch** — for severe data bugs, you can disable the feature server-side by flipping a Supabase column or env var, then push a fix build.

**This is why Phase 5 (device QA) isn't optional** — once it's shipped, you live with it until the next update.

---

## Quick reference: commands

```bash
cd expo

# Every release:
npm run typecheck
npm run test:smoke
# edit app.json (bump version + buildNumber)
git commit -am "Bump to X.Y.Z (build N)"
git push origin main

npx eas build --platform ios --profile production
npx eas submit --platform ios --latest

# Then: device QA → App Store Connect → submit for review → release
```
