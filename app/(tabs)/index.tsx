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
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { venues } from '@/mocks/venues';

export default function ExploreScreen() {
  const venue = venues[0];

  const availableSlots = venue.availableSlots.filter(slot => slot.available).length;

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
              router.push(`/venue/${venue.id}`);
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

        <View style={styles.amenitiesSection}>
          <Text style={styles.amenitiesTitle}>Amenities</Text>
          <View style={styles.amenitiesGrid}>
            {venue.amenities.map((amenity, index) => (
              <View key={index} style={styles.amenityItem}>
                <Text style={styles.amenityText}>{amenity}</Text>
              </View>
            ))}
          </View>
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
  amenitiesSection: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  amenitiesTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 16,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityItem: {
    backgroundColor: Colors.light.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  amenityText: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 120,
  },
});
