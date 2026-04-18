import { useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from './UserProvider';
import { supabase } from '@/lib/supabase-client';
import { UserProfile } from '@/types';

interface FriendEntry {
  friendshipId: string;
  user: UserProfile;
  since: string;
}

interface FriendRequestEntry {
  id: string;
  user: UserProfile;
  status: string;
  created_at: string;
}

const mapFriendship = (f: any, userId: string): FriendEntry => {
  const isRequester = f.requester_id === userId;
  const friend = isRequester ? f.addressee : f.requester;
  return {
    friendshipId: f.id,
    user: friend || { id: '', name: 'Unknown', email: '' },
    since: f.updated_at || f.created_at,
  };
};

const mapRequest = (r: any, type: 'incoming' | 'outgoing'): FriendRequestEntry => {
  const user = type === 'incoming' ? r.requester : r.addressee;
  return {
    id: r.id,
    user: user || { id: '', name: 'Unknown', email: '' },
    status: r.status,
    created_at: r.created_at,
  };
};

export const [FriendsProvider, useFriends] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const queryClient = useQueryClient();

  // Fetch accepted friends
  const friendsQuery = useQuery({
    queryKey: ['friends', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('friendships')
        .select('*, requester:users!friendships_requester_id_fkey(id, name, email, stats, total_karma), addressee:users!friendships_addressee_id_fkey(id, name, email, stats, total_karma)')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

      if (error) {
        console.warn('Failed to fetch friends:', error);
        return [];
      }

      return (data || []).map((f: any) => mapFriendship(f, user.id));
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 2,
  });

  // Fetch incoming requests
  const incomingRequestsQuery = useQuery({
    queryKey: ['friendRequests', 'incoming', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('friendships')
        .select('*, requester:users!friendships_requester_id_fkey(id, name, email, stats, total_karma)')
        .eq('status', 'pending')
        .eq('addressee_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Failed to fetch incoming requests:', error);
        return [];
      }

      return (data || []).map((r: any) => mapRequest(r, 'incoming'));
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 1,
  });

  // Fetch outgoing pending requests so we can show 'Requested' on buttons
  // the user already tapped (e.g. 'Add friend' on a squad member they've
  // already friend-requested but who hasn't accepted yet).
  const outgoingRequestsQuery = useQuery({
    queryKey: ['friendRequests', 'outgoing', user?.id],
    queryFn: async () => {
      if (!user?.id) return [] as string[];

      const { data, error } = await supabase
        .from('friendships')
        .select('addressee_id')
        .eq('status', 'pending')
        .eq('requester_id', user.id);

      if (error) {
        console.warn('Failed to fetch outgoing requests:', error);
        return [] as string[];
      }

      return (data || []).map((r: any) => r.addressee_id as string);
    },
    enabled: !!isSignedIn && !!user,
    staleTime: 1000 * 60 * 1,
  });

  const refreshFriends = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['friends'] });
    queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
  }, [queryClient]);

  // Send friend request
  const sendRequestMutation = useMutation({
    mutationFn: async (addresseeId: string) => {
      if (!user?.id) throw new Error('Must be signed in');

      // Check existing
      const { data: existing } = await supabase
        .from('friendships')
        .select('*')
        .or(`and(requester_id.eq.${user.id},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${user.id})`)
        .maybeSingle();

      if (existing) {
        if (existing.status === 'accepted') throw new Error('Already friends');
        if (existing.status === 'pending') throw new Error('Request already pending');
      }

      const { data, error } = await supabase
        .from('friendships')
        .insert({
          requester_id: user.id,
          addressee_id: addresseeId,
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => refreshFriends(),
  });

  // Accept friend request
  const acceptRequestMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const { data, error } = await supabase
        .from('friendships')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('id', friendshipId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => refreshFriends(),
  });

  // Decline friend request
  const declineRequestMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const { data, error } = await supabase
        .from('friendships')
        .update({ status: 'declined', updated_at: new Date().toISOString() })
        .eq('id', friendshipId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => refreshFriends(),
  });

  // Remove friend
  const removeFriendMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => refreshFriends(),
  });

  // Search users
  const searchUsersMutation = useMutation({
    mutationFn: async (query: string) => {
      if (!user?.id) return [];

      // Phone-only app: search by name only (we don't collect or expose email).
      const { data, error } = await supabase
        .from('users')
        .select('id, name, stats, total_karma')
        .neq('id', user.id)
        .ilike('name', `%${query}%`)
        .limit(20);

      if (error) throw error;
      return data || [];
    },
  });

  const isFriend = useCallback((userId: string) => {
    if (!friendsQuery.data) return false;
    return friendsQuery.data.some((f: FriendEntry) => f.user.id === userId);
  }, [friendsQuery.data]);

  const getFriendshipWith = useCallback((userId: string): FriendEntry | undefined => {
    if (!friendsQuery.data) return undefined;
    return friendsQuery.data.find((f: FriendEntry) => f.user.id === userId);
  }, [friendsQuery.data]);

  const hasPendingRequestTo = useCallback((userId: string) => {
    return (outgoingRequestsQuery.data || []).includes(userId);
  }, [outgoingRequestsQuery.data]);

  return {
    friends: (friendsQuery.data || []) as FriendEntry[],
    incomingRequests: (incomingRequestsQuery.data || []) as FriendRequestEntry[],
    isLoading: friendsQuery.isLoading,
    isRequestsLoading: incomingRequestsQuery.isLoading,
    sendRequest: sendRequestMutation,
    acceptRequest: acceptRequestMutation,
    declineRequest: declineRequestMutation,
    removeFriend: removeFriendMutation,
    searchUsers: searchUsersMutation,
    isFriend,
    getFriendshipWith,
    refreshFriends,
    friendCount: (friendsQuery.data || []).length,
    pendingCount: (incomingRequestsQuery.data || []).length,
    hasPendingRequestTo,
  };
});
