import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, MapPin, Star } from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { venues, sports } from '@/mocks/venues';

export default function ExploreScreen() {
  const [selectedSport, setSelectedSport] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredVenues = venues.filter((venue) => {
    const matchesSport = selectedSport === 'All' || venue.sport === selectedSport;
    const matchesSearch =
      venue.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      venue.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSport && matchesSearch;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Venues</Text>
          <Text style={styles.greeting}>Find and book sports venues near you</Text>
        </View>

        <View style={styles.searchContainer}>
          <Search color={Colors.light.secondaryText} size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search venues, sports..."
            placeholderTextColor={Colors.light.secondaryText}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
          contentContainerStyle={styles.categoriesContent}
        >
          {sports.map((sport) => (
            <TouchableOpacity
              key={sport.id}
              style={[
                styles.categoryChip,
                selectedSport === sport.name && styles.categoryChipActive,
              ]}
              onPress={() => setSelectedSport(sport.name)}
            >
              <Text style={styles.categoryIcon}>{sport.icon}</Text>
              <Text
                style={[
                  styles.categoryText,
                  selectedSport === sport.name && styles.categoryTextActive,
                ]}
              >
                {sport.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {selectedSport === 'All' ? 'All Venues' : `${selectedSport} Venues`}
            </Text>
            <Text style={styles.sectionCount}>
              {filteredVenues.length} {filteredVenues.length === 1 ? 'venue' : 'venues'}
            </Text>
          </View>

          {filteredVenues.map((venue) => (
            <TouchableOpacity
              key={venue.id}
              style={styles.venueCard}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push(`/venue/${venue.id}`);
              }}
            >
              <Image source={{ uri: venue.image }} style={styles.venueImage} />
              <View style={styles.venueInfo}>
                <View style={styles.venueHeader}>
                  <Text style={styles.venueName}>{venue.name}</Text>
                  <View style={styles.ratingContainer}>
                    <Star color="#FFB800" size={14} fill="#FFB800" />
                    <Text style={styles.rating}>{venue.rating}</Text>
                  </View>
                </View>
                <View style={styles.venueLocation}>
                  <MapPin color={Colors.light.secondaryText} size={14} />
                  <Text style={styles.locationText}>{venue.location}</Text>
                  <Text style={styles.distance}>• {venue.distance}</Text>
                </View>
                <View style={styles.venueFooter}>
                  <View style={styles.sportBadge}>
                    <Text style={styles.sportBadgeText}>{venue.sport}</Text>
                  </View>
                  <Text style={styles.price}>${venue.price}/hr</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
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
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.8,
  },
  greeting: {
    fontSize: 17,
    color: Colors.light.secondaryText,
    fontWeight: '500',
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: Colors.light.text,
  },
  categoriesContainer: {
    marginBottom: 24,
  },
  categoriesContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    gap: 6,
  },
  categoryChipActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 2,
    borderColor: Colors.light.primary,
    shadowColor: Colors.light.primary,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  categoryIcon: {
    fontSize: 18,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
  },
  categoryTextActive: {
    color: Colors.light.primary,
  },
  section: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
  },
  sectionCount: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    fontWeight: '500',
  },
  venueCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  venueImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#E5E5EA',
  },
  venueInfo: {
    padding: 16,
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  venueName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginLeft: 4,
  },
  distance: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  venueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sportBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  sportBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  bottomSpacing: {
    height: 120,
  },
});
