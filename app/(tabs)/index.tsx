import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Star, Clock } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';

import Colors from '@/constants/colors';
import { supabase } from '@/lib/supabase-client';

export default function ExploreScreen() {
  const venuesQuery = useQuery({
    queryKey: ['venues'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .order('rating', { ascending: false });

      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });

  const venue = venuesQuery.data?.[0];

  const today = new Date().toISOString().split('T')[0];
  const slotsQuery = useQuery({
    queryKey: ['slots', venue?.id, today],
    queryFn: async () => {
      if (!venue?.id) return [];
      const { data, error } = await supabase
        .from('venue_slots')
        .select('*')
        .eq('venue_id', venue.id)
        .eq('date', today)
        .order('start_time', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!venue?.id,
    staleTime: 1000 * 60 * 2,
  });

  const availableSlots = slotsQuery.data?.filter(slot => slot.is_available).length || 0;

  if (venuesQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading venues...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!venue) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>No venues available</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome</Text>
          <Text style={styles.greeting}>Book your court at {venue.name}</Text>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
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
                <Text style={styles.venueName}>{venue.name}</Text>
                <View style={styles.ratingContainer}>
                  <Star color="#FFB800" size={16} fill="#FFB800" />
                  <Text style={styles.rating}>{venue.rating}</Text>
                </View>
              </View>
              <View style={styles.venueLocation}>
                <MapPin color={Colors.light.secondaryText} size={16} />
                <Text style={styles.locationText}>{venue.location}</Text>
              </View>
              <View style={styles.availabilityRow}>
                <Clock color={Colors.light.primary} size={16} />
                <Text style={styles.availabilityText}>
                  {availableSlots} time slots available today
                </Text>
              </View>
              <View style={styles.venueFooter}>
                <View style={styles.sportBadge}>
                  <Text style={styles.sportBadgeText}>{venue.sport}</Text>
                </View>
                <Text style={styles.price}>${venue.price}/hr</Text>
              </View>
            </View>
          </TouchableOpacity>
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
  section: {
    paddingHorizontal: 20,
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
    height: 240,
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
    marginBottom: 10,
    gap: 6,
  },
  locationText: {
    fontSize: 15,
    color: Colors.light.secondaryText,
    marginLeft: 2,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 6,
  },
  availabilityText: {
    fontSize: 14,
    color: Colors.light.primary,
    fontWeight: '600',
    marginLeft: 2,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    textAlign: 'center',
  },
});
