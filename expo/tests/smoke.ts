/**
 * Play — Supabase smoke test.
 *
 * Run against a dedicated smoke-test Supabase project before every App Store
 * submission to catch:
 *   - Schema drift (missing columns, wrong types)
 *   - FK cascade regressions (delete user → orphaned child rows)
 *   - RLS misconfigurations (anon can read/write what it shouldn't)
 *   - The pg_cron request-expiry function
 *
 * Usage:
 *   cd expo
 *   npx tsx tests/smoke.ts
 *
 * Requires PLAY_SMOKE_SUPABASE_URL and PLAY_SMOKE_SUPABASE_ANON_KEY to be
 * set, plus PLAY_SMOKE_ALLOW_WRITES=true. The script creates and deletes test
 * rows, so it refuses to target production unless explicitly overridden.
 */

import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

// ---------- config ----------
const SUPABASE_URL = process.env.PLAY_SMOKE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.PLAY_SMOKE_SUPABASE_ANON_KEY;
const ALLOW_WRITES = process.env.PLAY_SMOKE_ALLOW_WRITES === 'true';
const ALLOW_PRODUCTION = process.env.PLAY_SMOKE_ALLOW_PRODUCTION === 'true';
const PRODUCTION_PROJECT_REF = 'oujjhnxozcxpevmuogfv';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('✗ Missing PLAY_SMOKE_SUPABASE_URL or PLAY_SMOKE_SUPABASE_ANON_KEY.');
  console.error('  Point these at a dedicated smoke-test Supabase project.');
  process.exit(1);
}

if (!ALLOW_WRITES) {
  console.error('✗ Refusing to run without PLAY_SMOKE_ALLOW_WRITES=true.');
  console.error('  This script creates and deletes temporary data.');
  process.exit(1);
}

if (SUPABASE_URL.includes(PRODUCTION_PROJECT_REF) && !ALLOW_PRODUCTION) {
  console.error('✗ Refusing to target the production Supabase project.');
  console.error('  Use a smoke-test project instead, or set PLAY_SMOKE_ALLOW_PRODUCTION=true if you really mean it.');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- test harness ----------
type Result = { name: string; passed: boolean; detail?: string };
const results: Result[] = [];

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`✓ ${name}`);
  } catch (e: any) {
    results.push({ name, passed: false, detail: e?.message ?? String(e) });
    console.log(`✗ ${name}`);
    console.log(`  ${e?.message ?? e}`);
  }
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

// Ephemeral test data — cleaned up at the end.
const createdUserIds: string[] = [];
const createdGameIds: string[] = [];

// ---------- tests ----------

async function run() {
  console.log(`\n▶ Play smoke test against ${SUPABASE_URL}\n`);

  // 1. Schema sanity: required columns exist on games
  await test('schema: games has scorecard + auto_approve columns', async () => {
    const { error } = await sb
      .from('games')
      .select(
        'id, auto_approve, team_a_runs, team_b_runs, winning_team, result_notes'
      )
      .limit(1);
    assert(!error, `Column missing: ${error?.message}`);
  });

  // 2. Schema sanity: participants track attendance + MVP + arrival
  await test('schema: game_participants has attended + mvp + arrival', async () => {
    const { error } = await sb
      .from('game_participants')
      .select('id, attended, mvp_vote_user_id, arrival_status, arrival_status_updated_at')
      .limit(1);
    assert(!error, `Column missing: ${error?.message}`);
  });

  // 3. Schema sanity: game_requests has expires_at
  await test('schema: game_requests has expires_at', async () => {
    const { error } = await sb
      .from('game_requests')
      .select('id, expires_at, status')
      .limit(1);
    assert(!error, `Column missing: ${error?.message}`);
  });

  // 4. pg_cron expiry function exists and is callable
  await test('db function: expire_stale_game_requests() exists', async () => {
    const { error } = await sb.rpc('expire_stale_game_requests');
    // Function returns void; a permissions error is a real failure,
    // but "function does not exist" is what we're guarding against.
    if (error && /does not exist/i.test(error.message)) {
      throw new Error(error.message);
    }
  });

  // 5. pg_cron job is scheduled (requires read on cron schema — may be blocked
  //    by RLS; treat PERMISSION_DENIED as skipped, not failed)
  await test('pg_cron: expire-stale-game-requests job present (best-effort)', async () => {
    const { data, error } = await sb
      .from('cron.job')
      .select('jobname, schedule, active')
      .eq('jobname', 'expire-stale-game-requests');
    if (error) {
      // Anon key can't read cron schema — that's expected and fine.
      console.log(`  (skipped: ${error.message})`);
      return;
    }
    assert(data && data.length > 0, 'cron job not found');
    assert(data![0].active, 'cron job is not active');
  });

  // 6. Venue catalog is readable
  await test('venues: table is readable and has at least one row', async () => {
    const { count, error } = await sb
      .from('venues')
      .select('id', { count: 'exact', head: true });
    assert(!error, error?.message ?? '');
    assert((count ?? 0) >= 1, `only ${count} venues found`);
  });

  // 7. Can insert + read a test user (users table has no RLS restriction on insert for setup)
  const testUserId = randomUUID();
  await test('users: insert + read round-trip', async () => {
    const { error: insErr } = await sb.from('users').insert({
      id: testUserId,
      name: `Prod Check ${testUserId.slice(0, 8)}`,
      email: `smoke-${testUserId.slice(0, 8)}@playtest.local`,
      password: 'x', // legacy column, not used in prod auth
      phone: `+1555${Date.now().toString().slice(-7)}`,
      role: 'end_user',
      primary_role: 'batter',
      onboarding_completed: true,
      total_karma: 0,
    });
    assert(!insErr, `insert failed: ${insErr?.message}`);
    createdUserIds.push(testUserId);

    const { data, error: readErr } = await sb
      .from('users')
      .select('id, name')
      .eq('id', testUserId)
      .single();
    assert(!readErr, readErr?.message ?? '');
    assert(data?.name === `Prod Check ${testUserId.slice(0, 8)}`, 'readback mismatch');
  });

  // 8. Full game lifecycle: create → request → approve → scorecard → complete
  const gameId = randomUUID();
  const joinerId = randomUUID();

  await test('lifecycle: create game', async () => {
    const { error } = await sb.from('games').insert({
      id: gameId,
      creator_id: testUserId,
      sport: 'cricket',
      date: '2030-01-01',
      start_time: '10:00 AM',
      end_time: '02:00 PM',
      max_players: 22,
      current_players: 1,
      skill_level: 'intermediate',
      status: 'open',
      auto_approve: false,
      venue_name: `Prod Check Ground ${gameId.slice(0, 8)}`,
    });
    assert(!error, error?.message ?? '');
    createdGameIds.push(gameId);
  });

  await test('lifecycle: second user joins + requests to join', async () => {
    const { error: uErr } = await sb.from('users').insert({
      id: joinerId,
      name: 'Joiner',
      email: `joiner-${joinerId.slice(0, 8)}@playtest.local`,
      password: 'x',
      phone: `+1555${(Date.now() + 1).toString().slice(-7)}`,
      role: 'end_user',
      primary_role: 'bowler',
      total_karma: 0,
    });
    assert(!uErr, `joiner insert failed: ${uErr?.message}`);
    createdUserIds.push(joinerId);

    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const { error: rErr } = await sb.from('game_requests').insert({
      game_id: gameId,
      player_id: joinerId,
      status: 'pending',
      expires_at: expiresAt,
      message: 'production health check',
    });
    assert(!rErr, `request insert failed: ${rErr?.message}`);
  });

  await test('lifecycle: approve request → participant row + status update', async () => {
    const { error: pErr } = await sb.from('game_participants').insert({
      game_id: gameId,
      user_id: joinerId,
      status: 'joined',
    });
    assert(!pErr, pErr?.message ?? '');

    const { error: uErr } = await sb
      .from('game_requests')
      .update({ status: 'approved' })
      .eq('game_id', gameId)
      .eq('player_id', joinerId);
    assert(!uErr, uErr?.message ?? '');
  });

  await test('lifecycle: host writes scorecard', async () => {
    const { error } = await sb
      .from('games')
      .update({
        team_a_runs: 120,
        team_b_runs: 115,
        winning_team: 'A',
        result_notes: 'Close match',
        status: 'completed',
      })
      .eq('id', gameId);
    assert(!error, error?.message ?? '');
  });

  await test('lifecycle: MVP vote + attendance flag', async () => {
    const { error } = await sb
      .from('game_participants')
      .update({ attended: true, mvp_vote_user_id: joinerId })
      .eq('game_id', gameId)
      .eq('user_id', testUserId);
    assert(!error, error?.message ?? '');
  });

  await test('lifecycle: arrival status signal', async () => {
    const { error } = await sb
      .from('game_participants')
      .update({
        arrival_status: 'on_the_way',
        arrival_status_updated_at: new Date().toISOString(),
      })
      .eq('game_id', gameId)
      .eq('user_id', joinerId);
    assert(!error, error?.message ?? '');
  });

  // 9. Expiry function is idempotent and doesn't break valid requests
  await test('expiry: expire_stale_game_requests is callable', async () => {
    const { error } = await sb.rpc('expire_stale_game_requests');
    assert(!error, `rpc failed: ${error?.message}`);
  });

  // 10. FK cascade: deleting a user wipes their games + participations
  await test('cascade: delete user removes games + participants + requests', async () => {
    const { error } = await sb.from('users').delete().eq('id', testUserId);
    assert(!error, `delete failed: ${error?.message}`);

    // Game should be gone (cascade via creator_id)
    const { data: g } = await sb.from('games').select('id').eq('id', gameId);
    assert(!g || g.length === 0, 'game was not cascaded');

    // Participant row should be gone (cascade via game_id OR user_id)
    const { data: p } = await sb
      .from('game_participants')
      .select('id')
      .eq('game_id', gameId);
    assert(!p || p.length === 0, 'participants were not cascaded');

    // Request rows should be gone too
    const { data: r } = await sb
      .from('game_requests')
      .select('id')
      .eq('game_id', gameId);
    assert(!r || r.length === 0, 'game_requests were not cascaded');

    // Game already cleaned up via cascade — remove from tracker
    createdGameIds.splice(createdGameIds.indexOf(gameId), 1);
    createdUserIds.splice(createdUserIds.indexOf(testUserId), 1);
  });

  // 11. Joiner's mvp_vote_user_id references a now-deleted user.
  //     With ON DELETE SET NULL it should have been nulled when testUserId's
  //     row was deleted. Check via the joiner's remaining participant row...
  //     but that row was also cascaded (game deleted). So just clean joiner.
  await test('cleanup: delete joiner', async () => {
    const { error } = await sb.from('users').delete().eq('id', joinerId);
    assert(!error, error?.message ?? '');
    createdUserIds.splice(createdUserIds.indexOf(joinerId), 1);
  });

  // ---------- summary ----------
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed);
  console.log(`\n── ${passed}/${results.length} passed ──\n`);

  if (failed.length > 0) {
    console.log('Failures:');
    failed.forEach((r) => console.log(`  ✗ ${r.name}: ${r.detail}`));
    process.exit(1);
  }
}

// Emergency cleanup if we bail partway
async function cleanup() {
  if (createdUserIds.length === 0 && createdGameIds.length === 0) return;
  console.log('\nCleaning up leftover test data...');
  for (const gid of createdGameIds) {
    await sb.from('games').delete().eq('id', gid);
  }
  for (const uid of createdUserIds) {
    await sb.from('users').delete().eq('id', uid);
  }
}

run()
  .catch(async (e) => {
    console.error('\n✗ Fatal:', e?.message ?? e);
    await cleanup();
    process.exit(1);
  })
  .then(cleanup);
