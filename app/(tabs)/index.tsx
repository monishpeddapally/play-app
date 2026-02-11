import { useState, useMemo } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Star, Clock, Search, X } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';

import Colors from '@/constants/colors';
import { supabase } from '@/lib/supabase-client';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FEATURED_CARD_WIDTH = SCREEN_WIDTH - 80;

const SPORT_FILTERS = ['All', 'Pickleball', 'Tennis', 'Badminton', 'Basketball'];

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
  });

  const venues = venuesQuery.data || [];

  const filteredVenues = useMemo(() => {
    let result = venues;
    if (selectedSport !== 'All') {
      result = result.filter((v: any) =>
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

  const featuredVenues = venues.slice(0, 3);

  if (venuesQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading venues...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Discover Courts</Text>
          <Text style={styles.subtitle}>Find and book courts near you</Text>
        </View>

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
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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

        {/* Featured Venues */}
        {featuredVenues.length > 0 && selectedSport === 'All' && !searchQuery && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Featured</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredRow}
              decelerationRate="fast"
              snapToInterval={FEATURED_CARD_WIDTH + 12}
            >
              {featuredVenues.map((venue: any) => (
                <TouchableOpacity
                  key={venue.id}
                  style={styles.featuredCard}
                  activeOpacity={0.7}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(`/venue/${venue.id}` as Href);
                  }}
                >
                  <Image source={{ uri: venue.image }} style={styles.featuredImage} />
                  <View style={styles.featuredOverlay}>
                    <View style={styles.featuredBadge}>
                      <Star color="#FFB800" size={12} fill="#FFB800" />
                      <Text style={styles.featuredRating}>{venue.rating}</Text>
                    </View>
                  </View>
                  <View style={styles.featuredInfo}>
                    <Text style={styles.featuredName} numberOfLines={1}>{venue.name}</Text>
                    <View style={styles.featuredLocationRow}>
                      <MapPin color={Colors.light.secondaryText} size={13} />
                      <Text style={styles.featuredLocation} numberOfLines={1}>{venue.location}</Text>
                    </View>
                    <View style={styles.featuredFooter}>
                      <View style={styles.sportBadge}>
                        <Text style={styles.sportBadgeText}>{venue.sport}</Text>
                      </View>
                      <Text style={styles.featuredPrice}>${venue.price}/hr</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* All Venues */}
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
              <TouchableOpacity
                key={venue.id}
                style={styles.venueCard}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(`/venue/${venue.id}` as Href);
                }}
              >
                <Image source={{ uri: venue.image }} style={styles.venueImage} />
                <View style={styles.venueInfo}>
                  <View style={styles.venueHeader}>
                    <Text style={styles.venueName} numberOfLines={1}>{venue.name}</Text>
                    <View style={styles.ratingContainer}>
                      <Star color="#FFB800" size={14} fill="#FFB800" />
                      <Text style={styles.rating}>{venue.rating}</Text>
                    </View>
                  </View>
                  <View style={styles.venueLocation}>
                    <MapPin color={Colors.light.secondaryText} size={14} />
                    <Text style={styles.locationText} numberOfLines={1}>{venue.location}</Text>
                  </View>
                  <View style={styles.venueFooter}>
                    <View style={styles.sportBadge}>
                      <Text style={styles.sportBadgeText}>{venue.sport}</Text>
                    </View>
                    <Text style={styles.price}>${venue.price}/hr</Text>
                  </View>
                </View>
              </TouchableOpacity>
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
  featuredRow: {
    paddingRight: 20,
    gap: 12,
  },
  featuredCard: {
    width: FEATURED_CARD_WIDTH,
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  featuredImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#E5E5EA',
  },
  featuredOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  featuredRating: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  featuredInfo: {
    padding: 14,
  },
  featuredName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  featuredLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  featuredLocation: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    flex: 1,
  },
  featuredFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featuredPrice: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  venueCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  venueImage: {
    width: 110,
    height: 110,
    backgroundColor: '#E5E5EA',
  },
  venueInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  venueName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rating: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    flex: 1,
  },
  venueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  sportBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sportBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.primary,
  },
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
  },
  loadingText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
  },
});
