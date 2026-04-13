import { useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Game } from '@/types';
import { useUser } from './UserProvider';
import { supabase } from '@/lib/supabase-client';
import { KARMA_ACTIONS } from '@/constants/karma';

async function awardKarmaQuiet(userId: string, action: string, referenceId?: string, referenceType?: string) {
  try {
    const points = KARMA_ACTIONS[action as keyof typeof KARMA_ACTIONS];
    if (!points) return;

    await supabase.from('karma_points').insert({
      user_id: userId,
      points,
      action,
      reference_id: referenceId || null,
      reference_type: referenceType || null,
      created_at: new Date().toISOString(),
    });

    // Update summary atomically
    const { data: existing } = await supabase
      .from('karma_summary')
      .select('total_points')
      .eq('user_id', userId)
      .maybeSingle();

    const newTotal = (existing?.total_points || 0) + points;
    let badge = 'rookie';
    if (newTotal >= 5000) badge = 'mvp';
    else if (newTotal >= 1500) badge = 'legend';
    else if (newTotal >= 500) badge = 'champion';
    else if (newTotal >= 200) badge = 'player';

    await supabase.from('karma_summary').upsert({
      user_id: userId,
      total_points: newTotal,
      current_badge: badge,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

    console.log(`[Karma] Awarded ${points} pts to ${userId} for ${action}`);
  } catch (error) {
    console.error('[Karma] Failed to award points:', error);
  }
}

const mapGame = (g: any): Game => ({
  id: g.id,
  creator_id: g.creator_id,
  venue_id: g.venue_id,
  venue_name: g.venues?.name || g.venue_name,
  venue_location: g.venues?.location || g.venue_location,
  venue_image: g.venues?.image || g.venue_image,
  sport: g.sport,
  date: g.date,
  start_time: g.start_time,
  end_time: g.end_time,
  max_players: g.max_players,
  current_players: g.current_players,
  skill_level: g.skill_level,
  price_per_player: g.price_per_player,
  status: g.status,
  description: g.description,
  creator_name: g.users?.name || g.creator_name || 'Unknown',
  created_at: g.created_at,
});

export const [GamesProvider, useGames] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const queryClient = useQueryClient();

  // Browse all open games
  const gamesQuery = useQuery({
    queryKey: ['games'],
    queryFn: async () => {
      try {
        // Only show future games (today or later)
        const today = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from('games')
          .select('*, venues(name, location, image), users!games_creator_id_fkey(name)')
          .in('status', ['open', 'full'])
          .gte('date', today)
          .order('date', { ascending: true });

        if (error) {
          console.error('Failed to fetch games:', error);
          return [];
        }

        return (data || []).map(mapGame);
      } catch (error) {
        console.error('Failed to fetch games:', error);
        return [];
      }
    },
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 2,
  });

  // My created + joined games
  const myGamesQuery = useQuery({
    queryKey: ['myGames', user?.id],
    queryFn: async () => {
      if (!user?.id) return { created: [], joined: [] };

      try {
        // Games I created
        const { data: created, error: createdError } = await supabase
          .from('games')
          .select('*, venues(name, location, image), users!games_creator_id_fkey(name)')
          .eq('creator_id', user.id)
          .order('created_at', { ascending: false });

        if (createdError) console.error('Failed to fetch created games:', createdError);

        // Games I joined (via game_participants)
        const { data: participations, error: joinedError } = await supabase
          .from('game_participants')
          .select('game_id, games(*, venues(name, location, image), users!games_creator_id_fkey(name))')
          .eq('user_id', user.id)
          .eq('status', 'joined');

        if (joinedError) console.error('Failed to fetch joined games:', joinedError);

        const createdGames = (created || []).map(mapGame);
        const joinedGames = (participations || [])
          .map((p: any) => (p.games ? mapGame(p.games) : null))
          .filter((g: any): g is Game => g !== null && g.creator_id !== user.id);

        return { created: createdGames, joined: joinedGames };
      } catch (error) {
        console.error('Failed to fetch my games:', error);
        return { created: [], joined: [] };
      }
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 2,
  });

  const refreshGames = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['games'] });
    queryClient.invalidateQueries({ queryKey: ['myGames'] });
  }, [queryClient]);

  // Create game mutation
  const createGameMutation = useMutation({
    mutationFn: async (input: {
      venue_id: string;
      sport: string;
      date: string;
      start_time: string;
      end_time: string;
      max_players: number;
      skill_level: 'beginner' | 'intermediate' | 'advanced';
      price_per_player?: number | null;
      description?: string | null;
    }) => {
      if (!user?.id) throw new Error('Must be signed in to create a game');

      const { data: game, error } = await supabase
        .from('games')
        .insert({
          creator_id: user.id,
          venue_id: input.venue_id,
          sport: input.sport,
          date: input.date,
          start_time: input.start_time,
          end_time: input.end_time,
          max_players: input.max_players,
          current_players: 1,
          skill_level: input.skill_level,
          price_per_player: input.price_per_player ?? null,
          description: input.description ?? null,
          status: 'open',
        })
        .select()
        .single();

      if (error) throw error;

      // Auto-join creator as participant
      await supabase.from('game_participants').insert({
        game_id: game.id,
        user_id: user.id,
        status: 'joined',
      });

      return game;
    },
    onSuccess: (game) => {
      refreshGames();
      if (user?.id && game?.id) {
        awardKarmaQuiet(user.id, 'GAME_CREATED', game.id, 'game');
      }
    },
  });

  // Join game mutation
  const joinGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      if (!user?.id) throw new Error('Must be signed in to join a game');

      // Check game isn't full
      const { data: game, error: fetchError } = await supabase
        .from('games')
        .select('current_players, max_players, status')
        .eq('id', gameId)
        .single();

      if (fetchError) throw fetchError;
      if (!game) throw new Error('Game not found');
      if (game.status === 'full') throw new Error('Game is full');
      if (game.current_players >= game.max_players) throw new Error('Game is full');

      // Add participant
      const { error: joinError } = await supabase
        .from('game_participants')
        .insert({
          game_id: gameId,
          user_id: user.id,
          status: 'joined',
        });

      if (joinError) throw joinError;

      // Update player count
      const newCount = (game.current_players || 0) + 1;
      await supabase
        .from('games')
        .update({
          current_players: newCount,
          status: newCount >= game.max_players ? 'full' : 'open',
        })
        .eq('id', gameId);

      return { success: true, gameId };
    },
    onSuccess: (result) => {
      refreshGames();
      if (user?.id && result?.gameId) {
        awardKarmaQuiet(user.id, 'GAME_JOINED', result.gameId, 'game');
      }
    },
  });

  // Leave game mutation
  const leaveGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      if (!user?.id) throw new Error('Must be signed in to leave a game');

      const { error } = await supabase
        .from('game_participants')
        .delete()
        .eq('game_id', gameId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Update player count
      const { data: game } = await supabase
        .from('games')
        .select('current_players')
        .eq('id', gameId)
        .single();

      if (game) {
        await supabase
          .from('games')
          .update({
            current_players: Math.max(0, (game.current_players || 1) - 1),
            status: 'open',
          })
          .eq('id', gameId);
      }

      return { success: true };
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Cancel game mutation
  const cancelGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      if (!user?.id) throw new Error('Must be signed in to cancel a game');

      const { error } = await supabase
        .from('games')
        .update({ status: 'cancelled' })
        .eq('id', gameId)
        .eq('creator_id', user.id);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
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
    joinGame: joinGameMutation,
    leaveGame: leaveGameMutation,
    cancelGame: cancelGameMutation,
    isGameJoined,
    isGameCreator,
    refreshGames,
  };
});
