# Play App — Pre-Publish Testing Checklist

Use this checklist to verify every feature and screen before submitting to the App Store.

---

## Authentication & Onboarding

- [ ] Phone number input formats correctly with (XXX) XXX-XXXX
- [ ] OTP sends successfully via Supabase
- [ ] OTP verification works and redirects to app
- [ ] "Resend" OTP works
- [ ] "Change phone number" returns to phone input
- [ ] Guest user can browse games on Home without signing in
- [ ] Guest user sees "Sign in" prompts on Matches, Profile, Friends tabs
- [ ] Onboarding cricket profile wizard completes all 5 steps (role, batting, bowling, fielding, skill)
- [ ] "Skip" button on onboarding works
- [ ] Profile data persists after onboarding completion

## Home Screen (index.tsx)

- [ ] Games load from Supabase and display in cards
- [ ] Pull-to-refresh works
- [ ] GameCard shows correct format label (not raw DB values like `box_cricket`)
- [ ] GameCard shows correct ball type label
- [ ] GameCard shows venue, date/time, player count, skill level
- [ ] GameCard shows creator name and avatar initial
- [ ] "Today" / "Tomorrow" date labels show correctly
- [ ] Player count progress bar fills proportionally
- [ ] "Full" badge shows when game is at capacity
- [ ] "Free" price label shows
- [ ] Tapping a GameCard navigates to Game Details
- [ ] "Host a Game" FAB/button works

## Matches Screen (activity.tsx)

- [ ] "Upcoming" tab shows future games the user has joined or created
- [ ] "Past" tab shows completed games
- [ ] Format badge shows proper label (Box Cricket, not box_cricket)
- [ ] "Hosting" badge shows on games user created
- [ ] Relative dates show correctly (Today, Tomorrow, day name, full date)
- [ ] Pull-to-refresh works
- [ ] Tapping a match card navigates to Game Details
- [ ] Empty state shows when no matches exist
- [ ] Tab badge counts are accurate

## Game Details (game/[id].tsx)

- [ ] Hero banner shows format label correctly
- [ ] Custom overs display when applicable
- [ ] Skill level badge shows with correct color
- [ ] Venue name and address display
- [ ] Date shows relative label (Today, Tomorrow)
- [ ] Time range shows (start – end)
- [ ] Player count (X / Y players) is accurate
- [ ] "XvX" format shows when players_per_side is set
- [ ] Spots remaining count is correct
- [ ] Host name shows correctly
- [ ] Cricket Details card shows: Format, Overs, Ball type, Per Side
- [ ] Ball type shows label (not raw DB value)
- [ ] Equipment provided badge shows when applicable
- [ ] Notes/description section shows when set
- [ ] "Request to Join" button works for non-joined users
- [ ] Request message input appears and submits
- [ ] "Request Pending" state shows correctly
- [ ] "Leave Match" works with confirmation dialog
- [ ] Late leave warning (< 24 hours) shows reliability penalty notice
- [ ] "Cancel Match" works for host with confirmation
- [ ] Join Requests section shows for host with Accept/Decline buttons
- [ ] Player list shows all participants with initials, names, roles
- [ ] "Host" tag shows on the game creator in player list
- [ ] Pull-to-refresh works
- [ ] Back button navigates correctly

## Create Game (create-game.tsx)

- [ ] All 9 cricket formats show in horizontal scroll
- [ ] Selecting a format updates overs and player defaults
- [ ] Overs stepper works (min 1, max 50)
- [ ] Players per side stepper works (min 2, max 15)
- [ ] Open slots stepper works (max = players_per_side * 2 - 1)
- [ ] Ball type chips (Leather, Tennis, Tape, Cork) toggle correctly
- [ ] Venue name is required — validation shows alert
- [ ] Venue address is optional
- [ ] Date picker shows next 14 days with Today/Tomorrow labels
- [ ] Time picker modal shows in dark theme
- [ ] Start time selection auto-adjusts end time if needed
- [ ] End time must be after start time — validation works
- [ ] Duration badge updates between time fields
- [ ] Skill level chips toggle correctly with colored borders
- [ ] Equipment toggle switch works
- [ ] Notes text area is optional
- [ ] "Create Game" button submits and shows success
- [ ] Created game appears immediately on Home and Matches screens

## Profile Screen (profile.tsx)

- [ ] Avatar displays correctly (cricket avatar or fallback initial)
- [ ] Tapping avatar opens AvatarPicker
- [ ] AvatarPicker shows all 8 avatars in grid
- [ ] Swiping down on AvatarPicker dismisses it (bottom sheet behavior)
- [ ] Selecting an avatar saves to Supabase
- [ ] Name and phone display correctly
- [ ] Role shows proper label (e.g., "All-Rounder" not "all_rounder")
- [ ] Edit button opens inline editing for name
- [ ] Save trims whitespace and enforces 2-40 chars
- [ ] Cancel restores original values
- [ ] Stats row: Matches, Hosted, Reliability % show correctly
- [ ] Reliability shield color: green (≥80), orange (≥50), red (<50)
- [ ] Cricket Profile card shows: Batting, Bowling, Fielding, Role with proper labels
- [ ] "Complete Cricket Profile" link shows when onboarding not done
- [ ] Menu items navigate: Friends, Settings, Help & Support
- [ ] Help & Support shows custom alert with support contact
- [ ] Sign Out works with confirmation dialog
- [ ] Guest user sees Sign In button

## Friends Screen (friends.tsx)

- [ ] "All" tab shows friend list with avatars and roles
- [ ] Friend role shows proper label (not raw DB value)
- [ ] Tapping a friend navigates to their Player Profile
- [ ] Remove friend button works with confirmation
- [ ] "Requests" tab shows incoming friend requests
- [ ] Accept/Decline buttons work
- [ ] Pending count badge shows on tab
- [ ] "Find Players" tab shows search input
- [ ] Search by name returns results
- [ ] "Add" button sends friend request with success alert
- [ ] Empty states show appropriate messages for each tab
- [ ] Pull-to-refresh works on All and Requests tabs

## Player Profile (player/[id].tsx)

- [ ] Player name and avatar initial display
- [ ] Role label shows correctly (not raw DB value)
- [ ] "Add Friend" button shows for non-friends
- [ ] "Friends" badge shows for existing friends
- [ ] Stats: Matches and Reliability % display
- [ ] Cricket Profile shows: Batting, Bowling, Fielding, Role with proper labels
- [ ] "No cricket profile set up" shows when empty
- [ ] Back button works

## Settings Screen (settings.tsx)

- [ ] Uses dark theme (not light)
- [ ] Header with back button shows
- [ ] Delete Account uses custom themed dialog (not native Alert.alert)
- [ ] Delete Account confirmation lists what will be deleted
- [ ] Cancelling keeps the account
- [ ] Confirming deletes data and signs out

## Rate Players (rate-players.tsx)

- [ ] Shows players from the game (excluding self)
- [ ] Progress bar shows current player / total
- [ ] Star ratings work for all 4 categories (Batting, Bowling, Fielding, Sportsmanship)
- [ ] "Next Player" button advances to next
- [ ] "Submit All Ratings" saves to Supabase
- [ ] Success alert shows with Done button
- [ ] Empty state shows when no players to rate

## Custom Dialogs & Alerts

- [ ] **No native iOS Alert.alert() anywhere in the app** — all dialogs use CustomAlert
- [ ] All alerts match dark theme
- [ ] Destructive actions use red text
- [ ] Cancel buttons work on all dialogs
- [ ] Alert component renders on every screen that uses it

## Visual & Theme Consistency

- [ ] All screens use dark background (#0F1419)
- [ ] All cards use dark card background (#1A2028) with border (#2A3038)
- [ ] Green accent (#00D084) used consistently
- [ ] No light theme screens (white backgrounds)
- [ ] All text is legible on dark backgrounds
- [ ] Tab bar renders correctly at bottom
- [ ] Safe area insets respected on all screens (no content under notch/home indicator)
- [ ] No raw database values visible anywhere (snake_case, underscores)
- [ ] All format labels display properly (Box Cricket, Tape Ball, T20, etc.)
- [ ] All role labels display properly (All-Rounder, Wicketkeeper, etc.)
- [ ] All batting/bowling/fielding labels display properly

## Performance & Edge Cases

- [ ] App doesn't crash on slow network
- [ ] Loading spinners show during data fetches
- [ ] Empty states show when lists are empty
- [ ] App handles signed-out state gracefully on all screens
- [ ] Navigation stack works (back buttons, deep links)
- [ ] Haptic feedback fires on key interactions
- [ ] Keyboard avoidance works on input screens (auth, create-game, profile edit)
- [ ] ScrollViews don't conflict with swipe gestures

## App Store Requirements

- [ ] App icon is set
- [ ] Splash screen loads correctly
- [ ] Publisher name shows as "Play" (not individual name)
- [ ] Privacy policy URL is set (if required)
- [ ] App name, description, and screenshots ready
- [ ] No test data or debug UI visible
- [ ] No console.error logs firing in normal usage
- [ ] EAS Build completes without errors
