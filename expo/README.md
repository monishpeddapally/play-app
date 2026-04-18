# Play — Cricket matchmaking for the Pacific Northwest

Play is the go-to app for pickup cricket in the PNW. Players can host matches,
find nearby games, request to join, and build a local cricket network.

**Platform**: Native iOS & Android (Expo / React Native)
**Auth**: Phone + OTP via Supabase
**Data**: Supabase (Postgres + Realtime + Row Level Security)

---

## Quick start

```bash
# Install dependencies
npm install --legacy-peer-deps   # (or bun install)

# Run the app
npx expo start
```

Scan the QR code with Expo Go on your device, or press `i` / `a` to open a
simulator.

---

## Project layout

```
expo/
├── app/                   # Expo Router screens
│   ├── (tabs)/            # Home, Activity, Friends, Profile
│   ├── auth.tsx           # Phone + OTP sign-in
│   ├── onboarding.tsx     # Cricket profile (role, batting, bowling, etc.)
│   ├── create-game.tsx    # Host a match
│   ├── game/[id].tsx      # Match details (join / leave / cancel / chat)
│   ├── player/[id].tsx    # Player profile
│   └── rate-players.tsx   # Post-match ratings
├── components/            # Reusable UI (GameCard, AvatarPicker, etc.)
├── providers/             # UserProvider, GamesProvider, FriendsProvider
├── lib/                   # Supabase client, auth, date/format helpers
├── backend/               # (Optional) Hono + tRPC placeholder for future
│                          # server-side logic. The live app talks to
│                          # Supabase directly — this is only a stub.
└── supabase/              # Edge Function stubs (currently empty)
```

---

## Environment

Configured in `eas.json` for production builds. For local dev create `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

Never commit service-role keys. The anon key is safe to expose.

---

## Build & ship

```bash
# Preview build (internal TestFlight-style)
eas build --platform ios --profile preview

# Production build
eas build --platform ios --profile production

# Submit to App Store Connect
eas submit --platform ios --profile production
```

ASC app ID, Apple Team ID, and bundle identifier are already configured
in `eas.json` and `app.json`.

---

## Testing checklist

See [`PRE_PUBLISH_CHECKLIST.md`](../PRE_PUBLISH_CHECKLIST.md) for a full
manual QA pass before submitting to the App Store.

For Apple App Review test accounts see [`TEST_ACCOUNTS.md`](./TEST_ACCOUNTS.md).
