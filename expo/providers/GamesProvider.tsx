import { useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Game, GameRequest } from '@/types';
import { useUser } from './UserProvider';
import { supabase } from '@/lib/supabase-client';
import { parseGameDateTime, estimateGameEndTime } from '@/lib/date-utils';

const debugLog = __DEV__ ? console.log : () => {};

const mapGame = (g: any): Game => ({
  id: g.id,
  creator_id: g.creator_id,
  venue_id: g.venue_id,
  venue_name: g.venues?.name || g.venue_name,
  venue_address: g.venue_address,
  venue_location: g.venues?.location || g.venue_location,
  venue_image: null, // No venue images
  sport: g.sport || 'Cricket',
  format: g.format,
  custom_overs: g.custom_overs,
  players_per_side: g.players_per_side,
  ball_type: g.ball_type,
  date: g.date,
  start_time: g.start_time,
  end_time: g.end_time,
  max_players: g.max_players,
  current_players: g.current_players,
  spots_total: g.spots_total,
  spots_filled: g.spots_filled,
  skill_level: g.skill_level,
  price_per_player: g.price_per_player,
  status: g.status,
  description: g.description,
  notes: g.notes,
  equipment_provided: g.equipment_provided,
  equipment_required: g.equipment_required,
  auto_approve: !!g.auto_approve,
  team_a_runs: g.team_a_runs,
  team_b_runs: g.team_b_runs,
  winning_team: g.winning_team,
  result_notes: g.result_notes,
  creator_name: g.users?.name || g.creator_name || 'Unknown',
  creator_avatar_id: g.users?.avatar_id || g.creator_avatar_id || null,
  created_at: g.created_at,
});

export const [GamesProvider, useGames] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const queryClient = useQueryClient();

  // Browse all open games (future only).
  //
  // Shorter staleTime + refetchOnMount ensures that when the home screen is
  // focused right after creating/joining a match, the new match shows up
  // immediately instead of waiting on the stale 2-minute window.
  //
  // `today` uses the LOCAL date (not UTC) — create-game stores dates in
  // local-timezone YYYY-MM-DD, so filtering by UTC split('T')[0] would drop
  // today's games for any user west of UTC after ~4pm local.
  const gamesQuery = useQuery({
    queryKey: ['games'],
    queryFn: async () => {
      try {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const { data, error } = await supabase
          .from('games')
          .select('*, venues(name, location, image), users!games_creator_id_fkey(name, avatar_id)')
          .in('status', ['open', 'full'])
          .gte('date', today)
          .order('date', { ascending: true });

        if (error) {
          console.warn('[gamesQuery] Failed:', error);
          return [];
        }

        debugLog(`[gamesQuery] Fetched ${data?.length ?? 0} games (today>=${today})`);
        return (data || []).map(mapGame);
      } catch (error) {
        console.warn('[gamesQuery] Threw:', error);
        return [];
      }
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60 * 2,
    refetchOnMount: 'always',
  });

  // My created + joined games (including past for "Past Matches")
  const myGamesQuery = useQuery({
    queryKey: ['myGames', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        debugLog('[myGamesQuery] Skipping — no user.id');
        return { created: [], joined: [] };
      }

      try {
        const { data: created, error: createdError } = await supabase
          .from('games')
          .select('*, venues(name, location, image), users!games_creator_id_fkey(name, avatar_id)')
          .eq('creator_id', user.id)
          .order('date', { ascending: false });

        if (createdError) console.warn('[myGamesQuery] created err:', createdError);

        const { data: participations, error: joinedError } = await supabase
          .from('game_participants')
          .select('game_id, games(*, venues(name, location, image), users!games_creator_id_fkey(name, avatar_id))')
          .eq('user_id', user.id)
          .eq('status', 'joined');

        if (joinedError) console.warn('[myGamesQuery] joined err:', joinedError);

        const createdGames = (created || []).map(mapGame);
        const joinedGames = (participations || [])
          .map((p: any) => (p.games ? mapGame(p.games) : null))
          .filter((g: any): g is Game => g !== null && g.creator_id !== user.id);

        debugLog(`[myGamesQuery] user=${user.id} created=${createdGames.length} joined=${joinedGames.length}`);
        return { created: createdGames, joined: joinedGames };
      } catch (error) {
        console.warn('[myGamesQuery] threw:', error);
        return { created: [], joined: [] };
      }
    },
    enabled: !!isSignedIn && !!user,
    // Shorter staleTime + refetch on mount so "My Matches" reflects a match
    // the user just created the instant they switch tabs, rather than after
    // a 2-minute stale window.
    staleTime: 1000 * 30,
    refetchOnMount: 'always',
  });

  const refreshGames = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['games'], refetchType: 'all' }),
      queryClient.invalidateQueries({ queryKey: ['myGames'], refetchType: 'all' }),
      queryClient.refetchQueries({ queryKey: ['games'], type: 'all' }),
      queryClient.refetchQueries({ queryKey: ['myGames'], type: 'all' }),
    ]);
  }, [queryClient]);

  // Create game mutation (cricket-specific)
  const createGameMutation = useMutation({
    mutationFn: async (input: {
      venue_id?: string | null;
      venue_name?: string;
      venue_address?: string;
      sport?: string;
      format?: string;
      custom_overs?: number;
      players_per_side?: number;
      ball_type?: string;
      date: string;
      start_time: string;
      end_time?: string | null;
      max_players: number;
      spots_total?: number;
      skill_level: 'beginner' | 'intermediate' | 'advanced';
      price_per_player?: number | null;
      description?: string | null;
      notes?: string | null;
      equipment_provided?: string[];
      equipment_required?: boolean;
      auto_approve?: boolean;
    }) => {
      if (!user?.id) throw new Error('Must be signed in to create a game');

      debugLog('[createGame] Starting insert for user:', user.id);
      const derivedEndTime = input.end_time ?? estimateGameEndTime(input.date, input.start_time, {
        format: input.format ?? null,
        customOvers: input.custom_overs ?? null,
        playersPerSide: input.players_per_side ?? null,
      });
      const insertPayload = {
        creator_id: user.id,
        venue_id: input.venue_id || null,
        venue_name: input.venue_name || null,
        venue_address: input.venue_address || null,
        sport: input.sport || 'Cricket',
        format: input.format || null,
        custom_overs: input.custom_overs || null,
        players_per_side: input.players_per_side || null,
        ball_type: input.ball_type || null,
        date: input.date,
        start_time: input.start_time,
        end_time: derivedEndTime,
        max_players: input.max_players,
        spots_total: input.spots_total || input.max_players,
        current_players: 1,
        spots_filled: 1,
        skill_level: input.skill_level,
        price_per_player: input.price_per_player ?? null,
        description: input.description ?? null,
        notes: input.notes ?? null,
        equipment_provided: input.equipment_provided || null,
        equipment_required: input.equipment_required ?? false,
        auto_approve: input.auto_approve ?? false,
        status: 'open',
      };
      debugLog('[createGame] Insert payload:', JSON.stringify(insertPayload));

      const { data: game, error } = await supabase
        .from('games')
        .insert(insertPayload)
        .select()
        .single();

      if (error) {
        console.warn('[createGame] Insert error:', JSON.stringify(error));
        throw error;
      }
      debugLog('[createGame] Game created:', game.id);

      // Auto-join creator as participant
      const { error: participantError } = await supabase.from('game_participants').insert({
        game_id: game.id,
        user_id: user.id,
        status: 'joined',
      });
      if (participantError) {
        console.warn('[createGame] Participant insert error:', JSON.stringify(participantError));
        // Don't throw here — the game was created successfully
      } else {
        debugLog('[createGame] Creator auto-joined as participant');
      }

      return game;
    },
    onSuccess: async (game) => {
      const createdGame = mapGame({
        ...game,
        users: {
          name: user?.name || game.creator_name || 'Unknown',
          avatar_id: user?.avatar_id || game.creator_avatar_id || null,
        },
      });

      queryClient.setQueryData(['games'], (prev: Game[] | undefined) => {
        const withoutCreated = (prev || []).filter((existing) => existing.id !== createdGame.id);
        return [createdGame, ...withoutCreated].sort((a, b) =>
          a.date === b.date
            ? a.start_time.localeCompare(b.start_time)
            : a.date.localeCompare(b.date)
        );
      });

      if (user?.id) {
        queryClient.setQueryData(['myGames', user.id], (prev: { created: Game[]; joined: Game[] } | undefined) => {
          const previous = prev || { created: [], joined: [] };
          const created = [
            createdGame,
            ...previous.created.filter((existing) => existing.id !== createdGame.id),
          ].sort((a, b) => {
            const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
            const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
            return bTime - aTime;
          });

          return {
            created,
            joined: previous.joined.filter((existing) => existing.id !== createdGame.id),
          };
        });
      }

      // Await the invalidation so callers that await mutateAsync can also
      // rely on fresh query data being in flight before they navigate. This
      // fixes a race where the user created a game, router.back()'d, and
      // then saw an empty list because the queries hadn't refetched yet.
      await refreshGames();
    },
  });

  // Request to join game mutation.
  //
  // Two paths:
  //   1. Host set auto_approve = TRUE -> insert straight into
  //      game_participants, bump current_players/spots_filled, notify the
  //      host with a lighter 'joined' notification. No pending-review step.
  //   2. Host set auto_approve = FALSE (default) -> existing behavior:
  //      insert a pending row into game_requests and notify the host so
  //      they can approve/reject from the game detail screen.
  const requestToJoinMutation = useMutation({
    mutationFn: async ({ gameId, message }: { gameId: string; message?: string }) => {
      if (!user?.id) throw new Error('Must be signed in');

      // Look up the host + approval mode up front so we can branch.
      const { data: gameData, error: gameErr } = await supabase
        .from('games')
        .select('creator_id, venue_name, auto_approve, current_players, max_players, spots_filled, spots_total')
        .eq('id', gameId)
        .maybeSingle();
      if (gameErr) throw gameErr;
      if (!gameData) throw new Error('Match not found');

      const playerName = user.name || 'A player';

      if (gameData.auto_approve) {
        // Open join: add as participant directly.
        const { error: partErr } = await supabase
          .from('game_participants')
          .insert({
            game_id: gameId,
            user_id: user.id,
            status: 'joined',
          });
        if (partErr) throw partErr;

        // Re-fetch fresh counts right before updating to minimise race window.
        const { data: freshGame } = await supabase
          .from('games')
          .select('current_players, spots_filled, max_players')
          .eq('id', gameId)
          .maybeSingle();
        const base = freshGame ?? gameData;
        const newCount = (base.current_players || 0) + 1;
        const newFilled = (base.spots_filled || 0) + 1;
        await supabase
          .from('games')
          .update({
            current_players: newCount,
            spots_filled: newFilled,
            status: newCount >= (base.max_players || 0) ? 'full' : 'open',
          })
          .eq('id', gameId);

        if (gameData.creator_id !== user.id) {
          await supabase.from('notifications').insert({
            user_id: gameData.creator_id,
            type: 'player_joined',
            title: 'New player joined',
            body: `${playerName} joined your ${gameData.venue_name || ''} match.`,
            game_id: gameId,
          });
        }

        return { success: true, gameId, autoApproved: true };
      }

      // Approval required: existing pending-request flow.
      const { error } = await supabase
        .from('game_requests')
        .insert({
          game_id: gameId,
          user_id: user.id,
          status: 'pending',
          message: message || null,
        });
      if (error) throw error;

      if (gameData.creator_id !== user.id) {
        await supabase.from('notifications').insert({
          user_id: gameData.creator_id,
          type: 'join_request',
          title: 'New Join Request',
          body: `${playerName} wants to join your ${gameData.venue_name || ''} match.`,
          game_id: gameId,
        });
      }

      return { success: true, gameId, autoApproved: false };
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Approve/reject join request (host only)
  const handleRequestMutation = useMutation({
    mutationFn: async ({ requestId, gameId, userId, action }: { 
      requestId: string; gameId: string; userId: string; action: 'approved' | 'rejected' 
    }) => {
      if (!user?.id) throw new Error('Must be signed in');

      const { error: updateError } = await supabase
        .from('game_requests')
        .update({ status: action, updated_at: new Date().toISOString() })
        .eq('id', requestId);

      if (updateError) throw updateError;

      // Get game info for notification
      const { data: gameInfo } = await supabase
        .from('games')
        .select('creator_id, venue_name, current_players, max_players, spots_filled, spots_total')
        .eq('id', gameId)
        .maybeSingle();

      if (action === 'approved') {
        // Guard against double-approve: skip if already a participant.
        const { data: existing } = await supabase
          .from('game_participants')
          .select('id')
          .eq('game_id', gameId)
          .eq('user_id', userId)
          .maybeSingle();

        if (!existing) {
          const { error: insertErr } = await supabase.from('game_participants').insert({
            game_id: gameId,
            user_id: userId,
            status: 'joined',
          });
          if (insertErr) throw insertErr;

          // Re-fetch fresh counts right before updating to minimise race window.
          const { data: freshGame } = await supabase
            .from('games')
            .select('current_players, spots_filled, max_players')
            .eq('id', gameId)
            .maybeSingle();
          const base = freshGame ?? gameInfo;
          if (base) {
            const newCount = (base.current_players || 0) + 1;
            const newFilled = (base.spots_filled || 0) + 1;
            await supabase
              .from('games')
              .update({
                current_players: newCount,
                spots_filled: newFilled,
                status: newCount >= base.max_players ? 'full' : 'open',
              })
              .eq('id', gameId);
          }
        }

        // Notify the player they were accepted
        const hostName = user.name || 'The host';
        await supabase.from('notifications').insert({
          user_id: userId,
          type: 'request_approved',
          title: 'Request Accepted',
          body: `${hostName} accepted you into the ${gameInfo?.venue_name || ''} match. You're in!`,
          game_id: gameId,
        });
      } else {
        // Notify the player they were declined
        await supabase.from('notifications').insert({
          user_id: userId,
          type: 'request_rejected',
          title: 'Request Declined',
          body: `Your request to join the ${gameInfo?.venue_name || ''} match was not accepted.`,
          game_id: gameId,
        });
      }

      return { success: true };
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Leave game mutation with 24hr reliability penalty
  const leaveGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      if (!user?.id) throw new Error('Must be signed in to leave a game');

      // Check if game is within 24 hours for reliability penalty
      const { data: gameInfo } = await supabase
        .from('games')
        .select('date, start_time, current_players, spots_filled')
        .eq('id', gameId)
        .maybeSingle();

      let penaltyTier: 'none' | 'moderate' | 'severe' = 'none';
      let hoursUntilGame = Infinity;
      if (gameInfo) {
        const gameDateTime = parseGameDateTime(gameInfo.date, gameInfo.start_time);
        const now = new Date();
        hoursUntilGame = (gameDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
        if (hoursUntilGame <= 12 && hoursUntilGame > 0) {
          penaltyTier = 'severe';   // -25 points
        } else if (hoursUntilGame <= 24 && hoursUntilGame > 0) {
          penaltyTier = 'moderate'; // -10 points
        }
      }

      // Remove participant
      const { error } = await supabase
        .from('game_participants')
        .delete()
        .eq('game_id', gameId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Re-fetch fresh counts right before updating to minimise race window.
      const { data: freshGame } = await supabase
        .from('games')
        .select('current_players, spots_filled')
        .eq('id', gameId)
        .maybeSingle();
      const base = freshGame ?? gameInfo;
      if (base) {
        await supabase
          .from('games')
          .update({
            current_players: Math.max(0, (base.current_players || 1) - 1),
            spots_filled: Math.max(0, (base.spots_filled || 1) - 1),
            status: 'open',
          })
          .eq('id', gameId);
      }

      // Record reliability event based on penalty tier. event_type must
      // match the reliability_events_event_type_check constraint in the
      // database: ('joined','left','left_late','no_show','completed').
      // Both late tiers map to 'left_late' — the severity is captured
      // by the `points` column, not a separate event_type.
      if (penaltyTier !== 'none') {
        const PENALTY = penaltyTier === 'severe' ? -25 : -10;

        await supabase.from('reliability_events').insert({
          user_id: user.id,
          game_id: gameId,
          event_type: 'left_late',
          points: PENALTY,
          penalty_applied: true,
        });

        // Update user reliability score
        const { data: userData } = await supabase
          .from('users')
          .select('reliability_score')
          .eq('id', user.id)
          .maybeSingle();

        if (userData) {
          const newScore = Math.max(0, (userData.reliability_score ?? 100) + PENALTY);
          await supabase
            .from('users')
            .update({ reliability_score: newScore })
            .eq('id', user.id);
        }
      }

      // Notify the host that a player left
      if (gameInfo) {
        const { data: gameFullInfo } = await supabase
          .from('games')
          .select('creator_id, venue_name, date')
          .eq('id', gameId)
          .maybeSingle();

        if (gameFullInfo && gameFullInfo.creator_id !== user.id) {
          const { data: leavingUser } = await supabase
            .from('users')
            .select('name')
            .eq('id', user.id)
            .maybeSingle();

          const playerName = leavingUser?.name || 'A player';
          const timeNote = hoursUntilGame <= 24
            ? ` (${Math.round(hoursUntilGame)}h before start)`
            : '';

          await supabase.from('notifications').insert({
            user_id: gameFullInfo.creator_id,
            type: 'player_left',
            title: 'Player Left Match',
            body: `${playerName} left your ${gameFullInfo.venue_name || ''} match${timeNote}. The spot is now open.`,
            game_id: gameId,
          });
        }
      }

      return { success: true, penaltyTier };
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Cancel game mutation. Hosts who cancel within 24 hours of start take
  // a reliability hit, mirroring the late-leave logic for players (but
  // tuned slightly heavier since a host cancel disrupts everyone who
  // joined). Severity is captured in `points`; event_type reuses the
  // 'left_late' value to satisfy the reliability_events check constraint.
  //
  // We also optimistically drop the cancelled game from the ['games']
  // browse cache and flip its status in ['myGames'] so the home banner
  // and browse list update instantly — without this, the cancelled match
  // lingers on screen until the refetch lands.
  const cancelGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      if (!user?.id) throw new Error('Must be signed in to cancel a game');

      // Look up start time so we can compute the penalty tier.
      const { data: gameInfo } = await supabase
        .from('games')
        .select('date, start_time, venue_name')
        .eq('id', gameId)
        .maybeSingle();

      let penaltyTier: 'none' | 'moderate' | 'severe' = 'none';
      if (gameInfo?.date && gameInfo?.start_time) {
        const gameDateTime = parseGameDateTime(gameInfo.date, gameInfo.start_time);
        const hoursUntilGame = (gameDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursUntilGame <= 12 && hoursUntilGame > 0) {
          penaltyTier = 'severe';   // -15 points
        } else if (hoursUntilGame <= 24 && hoursUntilGame > 0) {
          penaltyTier = 'moderate'; // -7 points
        }
      }

      const { error } = await supabase
        .from('games')
        .update({ status: 'cancelled' })
        .eq('id', gameId)
        .eq('creator_id', user.id);

      if (error) throw error;

      // Reliability penalty + audit row for late cancels.
      if (penaltyTier !== 'none') {
        const PENALTY = penaltyTier === 'severe' ? -15 : -7;

        await supabase.from('reliability_events').insert({
          user_id: user.id,
          game_id: gameId,
          event_type: 'left_late',
          points: PENALTY,
          penalty_applied: true,
        });

        const { data: userData } = await supabase
          .from('users')
          .select('reliability_score')
          .eq('id', user.id)
          .maybeSingle();

        if (userData) {
          const newScore = Math.max(0, (userData.reliability_score ?? 100) + PENALTY);
          await supabase
            .from('users')
            .update({ reliability_score: newScore })
            .eq('id', user.id);
        }
      }

      return { success: true, penaltyTier };
    },
    // Optimistically drop / flip status in cached arrays so the home
    // banner and browse list react instantly instead of waiting on the
    // next refetch. onError rollback is unnecessary — if the server
    // update fails we also refetch on settle, which will restore state.
    onMutate: async (gameId: string) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['games'] }),
        queryClient.cancelQueries({ queryKey: ['myGames'] }),
      ]);

      const prevGames = queryClient.getQueryData<Game[]>(['games']);
      const prevMyGames = queryClient.getQueryData<{ created: Game[]; joined: Game[] }>([
        'myGames',
        user?.id,
      ]);

      if (prevGames) {
        queryClient.setQueryData<Game[]>(
          ['games'],
          prevGames.filter((g) => g.id !== gameId),
        );
      }

      if (prevMyGames) {
        queryClient.setQueryData(['myGames', user?.id], {
          created: prevMyGames.created.map((g) =>
            g.id === gameId ? { ...g, status: 'cancelled' } : g,
          ),
          joined: prevMyGames.joined,
        });
      }

      return { prevGames, prevMyGames };
    },
    onError: (_err, _gameId, context) => {
      // Roll back on failure so the UI matches server truth.
      if (context?.prevGames) {
        queryClient.setQueryData(['games'], context.prevGames);
      }
      if (context?.prevMyGames) {
        queryClient.setQueryData(['myGames', user?.id], context.prevMyGames);
      }
    },
    onSettled: () => {
      refreshGames();
    },
  });

  const isGameJoined = useCallback((gameId: string) => {
    if (!myGamesQuery.data) return false;
    const allMyGameIds = [
      ...myGamesQuery.data.created.map((g: Game) => g.id),
      ...myGamesQuery.data.joined.map((g: Game) => g.id),
    ];
    return allMyGameIds.includes(gameId);
  }, [myGamesQuery.data]);

  const isGameCreator = useCallback((gameId: string) => {
    if (!myGamesQuery.data) return false;
    return myGamesQuery.data.created.some((g: Game) => g.id === gameId);
  }, [myGamesQuery.data]);

  return {
    games: (gamesQuery.data || []) as Game[],
    myCreatedGames: (myGamesQuery.data?.created || []) as Game[],
    myJoinedGames: (myGamesQuery.data?.joined || []) as Game[],
    isLoading: gamesQuery.isLoading,
    isMyGamesLoading: myGamesQuery.isLoading,
    createGame: createGameMutation,
    requestToJoin: requestToJoinMutation,
    handleRequest: handleRequestMutation,
    leaveGame: leaveGameMutation,
    cancelGame: cancelGameMutation,
    isGameJoined,
    isGameCreator,
    refreshGames,
  };
});
