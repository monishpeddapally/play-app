import { useState, useEffect, useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Game } from '@/types';
import { useUser } from './UserProvider';
import { trpcVanilla } from '@/lib/trpc';

export const [GamesProvider, useGames] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const queryClient = useQueryClient();

  // Browse all open games
  const gamesQuery = useQuery({
    queryKey: ['games'],
    queryFn: async () => {
      try {
        const result = await trpcVanilla.games.getGames.query({});
        return result as Game[];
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
      try {
        const result = await trpcVanilla.games.getMyGames.query();
        return result as { created: Game[]; joined: Game[] };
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
      return await trpcVanilla.games.createGame.mutate(input);
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Join game mutation
  const joinGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      return await trpcVanilla.games.joinGame.mutate({ gameId });
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Leave game mutation
  const leaveGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      return await trpcVanilla.games.leaveGame.mutate({ gameId });
    },
    onSuccess: () => {
      refreshGames();
    },
  });

  // Cancel game mutation
  const cancelGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      return await trpcVanilla.games.cancelGame.mutate({ gameId });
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
