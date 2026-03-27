import { useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from './UserProvider';
import { supabase } from '@/lib/supabase-client';
import { KarmaSummary, KarmaPoint } from '@/types';
import { KARMA_ACTIONS, getBadgeForPoints, getNextBadge, getProgressToNextBadge, BADGE_THRESHOLDS, type KarmaAction, type BadgeLevel } from '@/constants/karma';

const DEFAULT_SUMMARY: KarmaSummary = {
  user_id: '',
  total_points: 0,
  current_badge: 'rookie',
  games_played: 0,
  games_hosted: 0,
  bookings_made: 0,
  friends_invited: 0,
  updated_at: new Date().toISOString(),
};

export const [KarmaProvider, useKarma] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const queryClient = useQueryClient();

  // Fetch karma summary
  const summaryQuery = useQuery({
    queryKey: ['karmaSummary', user?.id],
    queryFn: async () => {
      if (!user?.id) return DEFAULT_SUMMARY;

      const { data, error } = await supabase
        .from('karma_summary')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Failed to fetch karma summary:', error);
        return { ...DEFAULT_SUMMARY, user_id: user.id };
      }

      return data || { ...DEFAULT_SUMMARY, user_id: user.id };
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 2,
  });

  // Fetch recent karma history
  const historyQuery = useQuery({
    queryKey: ['karmaHistory', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('karma_points')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) {
        console.error('Failed to fetch karma history:', error);
        return [];
      }

      return data || [];
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 2,
  });

  // Fetch leaderboard
  const leaderboardQuery = useQuery({
    queryKey: ['karmaLeaderboard'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('karma_summary')
        .select('*, user:users!karma_summary_user_id_fkey(id, name, email)')
        .order('total_points', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Failed to fetch leaderboard:', error);
        return [];
      }

      return (data || []).map((entry: any, index: number) => ({
        rank: index + 1,
        userId: entry.user_id,
        userName: entry.user?.name || 'Unknown',
        totalPoints: entry.total_points,
        currentBadge: entry.current_badge,
        gamesPlayed: entry.games_played,
      }));
    },
    staleTime: 1000 * 60 * 5,
  });

  const refreshKarma = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['karmaSummary'] });
    queryClient.invalidateQueries({ queryKey: ['karmaHistory'] });
    queryClient.invalidateQueries({ queryKey: ['karmaLeaderboard'] });
  }, [queryClient]);

  // Award karma points
  const awardKarmaMutation = useMutation({
    mutationFn: async (input: {
      action: KarmaAction;
      referenceId?: string;
      referenceType?: string;
    }) => {
      if (!user?.id) throw new Error('Must be signed in');

      const points = KARMA_ACTIONS[input.action];

      // Insert karma point
      const { data, error } = await supabase
        .from('karma_points')
        .insert({
          user_id: user.id,
          points,
          action: input.action,
          reference_id: input.referenceId || null,
          reference_type: input.referenceType || null,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Update summary
      const currentSummary = summaryQuery.data || { ...DEFAULT_SUMMARY, user_id: user.id };
      const newTotal = (currentSummary.total_points || 0) + points;
      const newBadge = getBadgeForPoints(newTotal);

      const updates: Record<string, any> = {
        total_points: newTotal,
        current_badge: newBadge,
        updated_at: new Date().toISOString(),
      };

      if (input.action === 'GAME_JOINED' || input.action === 'GAME_COMPLETED') {
        updates.games_played = (currentSummary.games_played || 0) + 1;
      }
      if (input.action === 'GAME_CREATED') {
        updates.games_hosted = (currentSummary.games_hosted || 0) + 1;
      }
      if (input.action === 'BOOKING_COMPLETED' || input.action === 'FIRST_BOOKING') {
        updates.bookings_made = (currentSummary.bookings_made || 0) + 1;
      }
      if (input.action === 'FRIEND_INVITED') {
        updates.friends_invited = (currentSummary.friends_invited || 0) + 1;
      }

      // Upsert summary
      const { error: summaryError } = await supabase
        .from('karma_summary')
        .upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' });

      if (summaryError) {
        console.error('Failed to update karma summary:', summaryError);
      }

      // Update user total_karma
      await supabase
        .from('users')
        .update({ total_karma: newTotal })
        .eq('id', user.id);

      return data;
    },
    onSuccess: () => refreshKarma(),
  });

  const summary = (summaryQuery.data || { ...DEFAULT_SUMMARY, user_id: user?.id || '' }) as KarmaSummary;
  const totalPoints = summary.total_points || 0;
  const currentBadge = getBadgeForPoints(totalPoints);
  const nextBadge = getNextBadge(currentBadge);
  const progress = getProgressToNextBadge(totalPoints);

  return {
    summary,
    history: (historyQuery.data || []) as KarmaPoint[],
    leaderboard: leaderboardQuery.data || [],
    isLoading: summaryQuery.isLoading,
    totalPoints,
    currentBadge,
    nextBadge,
    nextBadgeThreshold: nextBadge ? BADGE_THRESHOLDS[nextBadge] : null,
    progressToNextBadge: progress,
    awardKarma: awardKarmaMutation,
    refreshKarma,
  };
});
