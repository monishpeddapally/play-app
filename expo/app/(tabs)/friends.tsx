import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Search, UserPlus, UserCheck, UserX, ChevronRight, Users } from 'lucide-react-native';
import { useFriends } from '@/providers/FriendsProvider';
import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { UserProfile } from '@/types';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { ROLE_LABELS, displayLabel } from '@/lib/format-labels';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
};

type Tab = 'friends' | 'requests' | 'find';

export default function FriendsScreen() {
  const { user, isSignedIn } = useUser();
  const {
    friends,
    incomingRequests,
    isLoading,
    sendRequest,
    acceptRequest,
    declineRequest,
    removeFriend,
    searchUsers,
    refreshFriends,
    friendCount,
    pendingCount,
  } = useFriends();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [activeTab, setActiveTab] = useState<Tab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchUsers.mutateAsync(query);
      setSearchResults(results as UserProfile[]);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  }, [searchUsers]);

  const handleSendRequest = useCallback(async (addresseeId: string) => {
    try {
      await sendRequest.mutateAsync(addresseeId);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Sent', 'Friend request sent.');
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to send request');
    }
  }, [sendRequest, showAlert]);

  const handleAcceptRequest = useCallback(async (friendshipId: string) => {
    try {
      await acceptRequest.mutateAsync(friendshipId);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to accept request');
    }
  }, [acceptRequest, showAlert]);

  const handleDeclineRequest = useCallback(async (friendshipId: string) => {
    try {
      await declineRequest.mutateAsync(friendshipId);
      safeHaptics.impact();
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to decline request');
    }
  }, [declineRequest, showAlert]);

  const handleRemoveFriend = useCallback(async (friendshipId: string, name: string) => {
    showAlert('Remove Friend', `Remove ${name} from your friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeFriend.mutateAsync(friendshipId);
            safeHaptics.impact();
          } catch (error: any) {
            showAlert('Error', error.message || 'Failed to remove friend');
          }
        },
      },
    ]);
  }, [removeFriend, showAlert]);

  if (!isSignedIn) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyState}>
          <Users color={DARK.secondaryText} size={48} />
          <Text style={styles.emptyTitle}>Sign in to see friends</Text>
          <Text style={styles.emptySubtitle}>Connect with other cricket players</Text>
          <TouchableOpacity style={styles.signInBtn} onPress={() => router.push('/auth' as any)}>
            <Text style={styles.signInBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    );
  }

  const renderFriendItem = ({ item }: { item: any }) => (
    <Pressable
      style={styles.friendCard}
      onPress={() => router.push(`/player/${item.user.id}` as any)}
    >
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>
          {(item.user.name || '?').charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.user.name || 'Unknown'}</Text>
        <Text style={styles.friendRole}>
          {displayLabel(item.user.primary_role, ROLE_LABELS) || 'Player'}
        </Text>
      </View>
      <Pressable
        style={styles.removeButton}
        onPress={() => handleRemoveFriend(item.friendshipId, item.user.name)}
      >
        <UserX color={DARK.red} size={16} />
      </Pressable>
    </Pressable>
  );

  const renderRequestItem = ({ item }: { item: any }) => (
    <View style={styles.friendCard}>
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>
          {(item.user.name || '?').charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.user.name || 'Unknown'}</Text>
        <Text style={styles.friendRole}>{displayLabel(item.user.primary_role, ROLE_LABELS) || 'Player'}</Text>
      </View>
      <View style={styles.requestActions}>
        <TouchableOpacity style={styles.acceptButton} onPress={() => handleAcceptRequest(item.id)}>
          <UserCheck color="#000" size={16} />
          <Text style={styles.acceptText}>Accept</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.declineButton} onPress={() => handleDeclineRequest(item.id)}>
          <UserX color={DARK.red} size={16} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchResult = ({ item }: { item: UserProfile }) => (
    <Pressable
      style={styles.friendCard}
      onPress={() => router.push(`/player/${item.id}` as any)}
    >
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>
          {(item.name || '?').charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.name || 'Unknown'}</Text>
        <Text style={styles.friendRole}>{item.email}</Text>
      </View>
      <TouchableOpacity style={styles.addButton} onPress={() => handleSendRequest(item.id)}>
        <UserPlus color="#000" size={16} />
        <Text style={styles.addText}>Add</Text>
      </TouchableOpacity>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        <Text style={styles.subtitle}>{friendCount} friends</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'friends' as Tab, label: 'All' },
          { key: 'requests' as Tab, label: `Requests${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          { key: 'find' as Tab, label: 'Find Players' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => {
              setActiveTab(tab.key);
              safeHaptics.impact();
            }}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search (Find tab) */}
      {activeTab === 'find' && (
        <View style={styles.searchContainer}>
          <Search color={DARK.secondaryText} size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or email..."
            placeholderTextColor={DARK.secondaryText}
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      )}

      {/* Content */}
      {activeTab === 'friends' && (
        <FlatList
          data={friends}
          renderItem={renderFriendItem}
          keyExtractor={(item) => item.friendshipId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refreshFriends} tintColor={DARK.green} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Users color={DARK.secondaryText} size={48} />
              <Text style={styles.emptyTitle}>No friends yet</Text>
              <Text style={styles.emptySubtitle}>Find cricket players and send friend requests</Text>
            </View>
          }
        />
      )}

      {activeTab === 'requests' && (
        <FlatList
          data={incomingRequests}
          renderItem={renderRequestItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refreshFriends} tintColor={DARK.green} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <UserPlus color={DARK.secondaryText} size={48} />
              <Text style={styles.emptyTitle}>No pending requests</Text>
              <Text style={styles.emptySubtitle}>When someone sends you a friend request, it shows here</Text>
            </View>
          }
        />
      )}

      {activeTab === 'find' && (
        <>
          {isSearching && (
            <ActivityIndicator style={styles.loader} color={DARK.green} />
          )}
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              searchQuery.length >= 2 && !isSearching ? (
                <View style={styles.emptyState}>
                  <Search color={DARK.secondaryText} size={48} />
                  <Text style={styles.emptyTitle}>No players found</Text>
                  <Text style={styles.emptySubtitle}>Try a different search term</Text>
                </View>
              ) : null
            }
          />
        </>
      )}

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: DARK.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 4,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  activeTab: {
    backgroundColor: DARK.green + '20',
    borderColor: DARK.green,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: DARK.secondaryText,
  },
  activeTabText: {
    color: DARK.green,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: DARK.text,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: DARK.green + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: DARK.green,
    fontSize: 18,
    fontWeight: '700',
  },
  friendInfo: {
    flex: 1,
    marginLeft: 12,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK.text,
  },
  friendRole: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  acceptText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
  declineButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.red + '20',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK.green,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  addText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
  removeButton: {
    padding: 8,
    marginRight: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DARK.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  signInBtn: {
    backgroundColor: DARK.green,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
  },
  signInBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  loader: {
    marginVertical: 20,
  },
});
