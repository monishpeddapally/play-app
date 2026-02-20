import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Search, UserPlus, UserCheck, UserX, ChevronRight, Users } from 'lucide-react-native';
import { useFriends } from '@/providers/FriendsProvider';
import { useUser } from '@/providers/UserProvider';
import { UserProfile } from '@/types';
import Colors from '@/constants/colors';
import { safeHaptics, Haptics } from '@/lib/haptics';

type Tab = 'friends' | 'requests' | 'find';

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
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
      Alert.alert('Sent!', 'Friend request sent.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send request');
    }
  }, [sendRequest]);

  const handleAcceptRequest = useCallback(async (friendshipId: string) => {
    try {
      await acceptRequest.mutateAsync(friendshipId);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to accept request');
    }
  }, [acceptRequest]);

  const handleDeclineRequest = useCallback(async (friendshipId: string) => {
    try {
      await declineRequest.mutateAsync(friendshipId);
      safeHaptics.impact();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to decline request');
    }
  }, [declineRequest]);

  const handleRemoveFriend = useCallback(async (friendshipId: string, name: string) => {
    Alert.alert(
      'Remove Friend',
      `Are you sure you want to remove ${name} from your friends?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFriend.mutateAsync(friendshipId);
              safeHaptics.impact();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to remove friend');
            }
          },
        },
      ]
    );
  }, [removeFriend]);

  if (!isSignedIn) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Users color={Colors.light.secondaryText} size={48} />
          <Text style={styles.emptyTitle}>Sign in to see friends</Text>
          <Text style={styles.emptySubtitle}>Connect with other players and grow your network</Text>
        </View>
      </View>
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
        <Text style={styles.friendEmail}>{item.user.email}</Text>
      </View>
      <Pressable
        style={styles.removeButton}
        onPress={() => handleRemoveFriend(item.friendshipId, item.user.name)}
      >
        <UserX color="#EF4444" size={18} />
      </Pressable>
      <ChevronRight color={Colors.light.secondaryText} size={18} />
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
        <Text style={styles.friendEmail}>{item.user.email}</Text>
      </View>
      <View style={styles.requestActions}>
        <Pressable
          style={styles.acceptButton}
          onPress={() => handleAcceptRequest(item.id)}
        >
          <UserCheck color="#fff" size={16} />
          <Text style={styles.acceptText}>Accept</Text>
        </Pressable>
        <Pressable
          style={styles.declineButton}
          onPress={() => handleDeclineRequest(item.id)}
        >
          <UserX color="#EF4444" size={16} />
        </Pressable>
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
        <Text style={styles.friendEmail}>{item.email}</Text>
      </View>
      <Pressable
        style={styles.addButton}
        onPress={() => handleSendRequest(item.id)}
      >
        <UserPlus color="#fff" size={16} />
        <Text style={styles.addText}>Add</Text>
      </Pressable>
    </Pressable>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        <Text style={styles.subtitle}>{friendCount} friends</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'friends' as Tab, label: 'All Friends' },
          { key: 'requests' as Tab, label: `Requests${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          { key: 'find' as Tab, label: 'Find' },
        ].map((tab) => (
          <Pressable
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
          </Pressable>
        ))}
      </View>

      {/* Search (Find tab) */}
      {activeTab === 'find' && (
        <View style={styles.searchContainer}>
          <Search color={Colors.light.secondaryText} size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or email..."
            placeholderTextColor={Colors.light.secondaryText}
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
            <RefreshControl refreshing={isLoading} onRefresh={refreshFriends} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Users color={Colors.light.secondaryText} size={48} />
              <Text style={styles.emptyTitle}>No friends yet</Text>
              <Text style={styles.emptySubtitle}>Find players and send friend requests</Text>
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
            <RefreshControl refreshing={isLoading} onRefresh={refreshFriends} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <UserPlus color={Colors.light.secondaryText} size={48} />
              <Text style={styles.emptyTitle}>No pending requests</Text>
              <Text style={styles.emptySubtitle}>When someone sends you a friend request, it will appear here</Text>
            </View>
          }
        />
      )}

      {activeTab === 'find' && (
        <>
          {isSearching && (
            <ActivityIndicator style={styles.loader} color={Colors.light.primary} />
          )}
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              searchQuery.length >= 2 && !isSearching ? (
                <View style={styles.emptyState}>
                  <Search color={Colors.light.secondaryText} size={48} />
                  <Text style={styles.emptyTitle}>No users found</Text>
                  <Text style={styles.emptySubtitle}>Try a different search term</Text>
                </View>
              ) : null
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 4,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  activeTab: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  activeTabText: {
    color: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.light.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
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
    color: Colors.light.text,
  },
  friendEmail: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  acceptText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  declineButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  addText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  removeButton: {
    padding: 8,
    marginRight: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  loader: {
    marginVertical: 20,
  },
});
