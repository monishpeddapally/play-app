import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Star, Search, X, ChevronRight, Flame, Zap, Trophy, Target } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { useQuery } from '@tanstack/react-query';

import Colors from '@/constants/colors';
import { supabase } from '@/lib/supabase-client';
import { useStreak } from '@/providers/StreakProvider';
import { useKarma } from '@/providers/KarmaProvider';
import { useUser } from '@/providers/UserProvider';
import { getLeagueForXP } from '@/constants/gamification';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_PADDING = 20;
const CARD_WIDTH = SCREEN_WIDTH - CARD_PADDING * 2;
const CAROUSEL_HEIGHT = 180;

const SPORT_FILTERS = ['All', 'Pickleball', 'Tennis', 'Badminton', 'Basketball', 'Volleyball', 'Racquetball', 'Squash', 'Table Tennis', 'Swimming', 'Rock Climbing'];

function VenueCard({ venue }: { venue: any }) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const images = venue.images?.length > 0 ? venue.images : [venue.image];

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / CARD_WIDTH);
    setActiveImageIndex(index);
  }, []);

  return (
    <TouchableOpacity
      style={styles.venueCard}
      activeOpacity={0.85}
      onPress={() => {
        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/venue/${venue.id}` as Href);
      }}
    >
      {/* Image Carousel */}
      <View style={styles.carouselContainer}>
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          keyExtractor={(_, index) => index.toString()}
          renderItem={({ item }) => (
            <Image source={{ uri: item }} style={styles.carouselImage} />
          )}
          bounces={false}
        />
        {images.length > 1 && (
          <View style={styles.dotsContainer}>
            {images.map((_: string, index: number) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  activeImageIndex === index && styles.dotActive,
                ]}
              />
            ))}
          </View>
        )}
        {/* Rating Badge */}
        <View style={styles.ratingBadge}>
          <Star color="#FFB800" size={12} fill="#FFB800" />
          <Text style={styles.ratingBadgeText}>{Number(venue.rating).toFixed(1)}</Text>
        </View>
      </View>

      {/* Venue Info */}
      <View style={styles.venueInfo}>
        <View style={styles.venueHeader}>
          <Text style={styles.venueName} numberOfLines={1}>{venue.name}</Text>
          <ChevronRight color={Colors.light.secondaryText} size={18} />
        </View>

        <View style={styles.venueLocation}>
          <MapPin color={Colors.light.secondaryText} size={14} />
          <Text style={styles.locationText} numberOfLines={1}>{venue.location}</Text>
        </View>

        <View style={styles.venueFooter}>
          <View style={styles.badgesRow}>
            <View style={styles.sportBadge}>
              <Text style={styles.sportBadgeText}>{venue.sport}</Text>
            </View>
            {venue.amenities?.slice(0, 2).map((amenity: string) => (
              <View key={amenity} style={styles.amenityBadge}>
                <Text style={styles.amenityBadgeText}>{amenity}</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.price, venue.price === 0 && styles.priceFree]}>
            {venue.price === 0 ? 'Free w/ ID' : `$${venue.price}/hr`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function GamificationBar() {
  const { isSignedIn } = useUser();
  const { streak, completedChallengesCount, totalChallenges, recordActivity } = useStreak();
  const { totalPoints } = useKarma();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const league = getLeagueForXP(totalPoints);

  useEffect(() => {
    if (isSignedIn) {
      recordActivity();
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (streak.currentStreak > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [streak.currentStreak]);

  if (!isSignedIn) return null;

  return (
    <View style={gamStyles.container}>
      <Pressable
        style={gamStyles.streakChip}
        onPress={() => {
          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
          router.push('/karma' as Href);
        }}
      >
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Flame
            color={streak.currentStreak > 0 ? '#FF6B35' : '#C7C7CC'}
            size={20}
            fill={streak.currentStreak > 0 ? '#FF6B35' : 'none'}
          />
        </Animated.View>
        <Text style={[
          gamStyles.streakText,
          streak.currentStreak > 0 && gamStyles.streakTextActive,
        ]}>
          {streak.currentStreak}
        </Text>
      </Pressable>

      <Pressable
        style={gamStyles.xpChip}
        onPress={() => {
          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
          router.push('/karma' as Href);
        }}
      >
        <Zap color="#FFD700" size={16} fill="#FFD700" />
        <Text style={gamStyles.xpText}>{totalPoints}</Text>
      </Pressable>

      <Pressable
        style={[gamStyles.leagueChip, { backgroundColor: league.color + '18' }]}
        onPress={() => {
          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
          router.push('/karma' as Href);
        }}
      >
        <Trophy color={league.color} size={16} />
        <Text style={[gamStyles.leagueText, { color: league.color }]}>{league.name}</Text>
      </Pressable>

      <Pressable
        style={gamStyles.questChip}
        onPress={() => {
          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
          router.push('/karma' as Href);
        }}
      >
        <Target color="#10B981" size={16} />
        <Text style={gamStyles.questText}>{completedChallengesCount}/{totalChallenges}</Text>
      </Pressable>
    </View>
  );
}

const gamStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: '#C7C7CC',
  },
  streakTextActive: {
    color: '#FF6B35',
  },
  xpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  xpText: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: '#FFB800',
  },
  leagueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  leagueText: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  questChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  questText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: '#10B981',
  },
});

export default function ExploreScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All');

  const venuesQuery = useQuery({
    queryKey: ['venues'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .order('rating', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 5,
    retry: 3,
  });

  const venues = venuesQuery.data || [];

  const filteredVenues = useMemo(() => {
    let result = venues;
    if (selectedSport !== 'All') {
      result = result.filter((v: any) =>
        v.sport?.toLowerCase() === 'multi-sport' ||
        v.sport?.toLowerCase().includes(selectedSport.toLowerCase())
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (v: any) =>
          v.name?.toLowerCase().includes(q) ||
          v.location?.toLowerCase().includes(q) ||
          v.sport?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [venues, selectedSport, searchQuery]);

  const handleRefresh = useCallback(() => {
    venuesQuery.refetch();
  }, [venuesQuery]);

  if (venuesQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Loading venues...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (venuesQuery.isError) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorTitle}>Unable to load venues</Text>
          <Text style={styles.loadingText}>Check your connection and try again</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={venuesQuery.isFetching && !venuesQuery.isLoading}
            onRefresh={handleRefresh}
            tintColor={Colors.light.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Discover Courts</Text>
          <Text style={styles.subtitle}>Find and book courts near you</Text>
        </View>

        {/* Gamification Bar */}
        <GamificationBar />

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color={Colors.light.secondaryText} size={20} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search venues, sports, locations..."
              placeholderTextColor={Colors.light.secondaryText}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X color={Colors.light.secondaryText} size={18} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Sport Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {SPORT_FILTERS.map((sport) => (
            <TouchableOpacity
              key={sport}
              style={[
                styles.filterChip,
                selectedSport === sport && styles.filterChipActive,
              ]}
              onPress={() => {
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                setSelectedSport(sport);
              }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedSport === sport && styles.filterChipTextActive,
                ]}
              >
                {sport}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Venues List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {searchQuery ? 'Search Results' : selectedSport !== 'All' ? `${selectedSport} Courts` : 'All Venues'}
          </Text>
          <Text style={styles.sectionCount}>{filteredVenues.length} venues</Text>

          {filteredVenues.length === 0 ? (
            <View style={styles.emptyState}>
              <Search color={Colors.light.secondaryText} size={48} />
              <Text style={styles.emptyTitle}>No venues found</Text>
              <Text style={styles.emptySubtitle}>Try a different search or filter</Text>
            </View>
          ) : (
            filteredVenues.map((venue: any) => (
              <VenueCard key={venue.id} venue={venue} />
            ))
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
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
    paddingBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.light.text,
    marginLeft: 10,
    fontWeight: '500',
  },
  filtersRow: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  sectionCount: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    marginBottom: 12,
  },

  // Venue Card
  venueCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  carouselContainer: {
    width: CARD_WIDTH,
    height: CAROUSEL_HEIGHT,
    position: 'relative',
  },
  carouselImage: {
    width: CARD_WIDTH,
    height: CAROUSEL_HEIGHT,
    backgroundColor: '#E5E5EA',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    width: 18,
  },
  ratingBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.text,
  },

  // Venue Info
  venueInfo: {
    padding: 14,
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  venueName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  venueLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  locationText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    flex: 1,
  },
  venueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  sportBadge: {
    backgroundColor: '#E8F5F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sportBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  amenityBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  amenityBadgeText: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.light.secondaryText,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  priceFree: {
    color: Colors.light.primary,
  },

  // States
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.light.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginTop: 4,
  },
  bottomSpacing: {
    height: 120,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
