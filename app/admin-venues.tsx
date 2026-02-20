import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, Plus, Edit, Trash2, Calendar } from 'lucide-react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase-client';
import Colors from '@/constants/colors';
import { safeHaptics, Haptics } from '@/lib/haptics';

export default function AdminVenuesScreen() {
  const queryClient = useQueryClient();

  // Debug: Log current auth user
  useState(() => {
    supabase.auth.getUser().then(({ data }) => {
      console.log('=== DEBUG AUTH INFO ===');
      console.log('Supabase Auth UID:', data.user?.id);
      console.log('Supabase Auth Email:', data.user?.email);
      console.log('Supabase Auth Phone:', data.user?.phone);
    });
  });

  // Fetch all venues
  const venuesQuery = useQuery({
    queryKey: ['all-venues'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .order('name');

      if (error) throw error;
      return data || [];
    },
  });

  const deleteVenueMutation = useMutation({
    mutationFn: async (venueId: string) => {
      console.log('=== Starting venue deletion ===');
      console.log('Venue ID:', venueId);

      // Delete all slots for this venue first
      const { data: slotsData, error: slotsError } = await supabase
        .from('venue_slots')
        .delete()
        .eq('venue_id', venueId)
        .select();

      console.log('Slots deletion result:', { data: slotsData, error: slotsError });

      if (slotsError) {
        console.error('Error deleting slots:', slotsError);
        throw new Error(`Failed to delete venue slots: ${slotsError.message}`);
      }

      // Then delete the venue
      const { data: venueData, error: venueError } = await supabase
        .from('venues')
        .delete()
        .eq('id', venueId)
        .select();

      console.log('Venue deletion result:', { data: venueData, error: venueError });

      if (venueError) {
        console.error('Error deleting venue:', venueError);
        throw new Error(`Failed to delete venue: ${venueError.message}`);
      }

      if (!venueData || venueData.length === 0) {
        console.error('No venue was deleted - RLS likely blocking');
        throw new Error('Failed to delete venue - permission denied or venue not found');
      }

      console.log('=== Venue deleted successfully ===');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-venues'] });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Venue deleted successfully');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to delete venue');
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleDeleteVenue = (venueId: string, venueName: string) => {
    Alert.alert(
      'Delete Venue',
      `Are you sure you want to delete "${venueName}"? This will also delete all associated slots and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteVenueMutation.mutate(venueId),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>

          {venuesQuery.isLoading ? (
            <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
          ) : venuesQuery.data?.length === 0 ? (
            <Text style={styles.emptyText}>No venues found</Text>
          ) : (
            venuesQuery.data?.map((venue) => (
              <TouchableOpacity
                key={venue.id}
                style={styles.venueCard}
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  router.push(`/admin-venue-slots/${venue.id}` as any);
                }}
              >
                <View style={styles.venueInfo}>
                  <Text style={styles.venueName}>{venue.name}</Text>
                  <Text style={styles.venueLocation}>{venue.location}</Text>
                  <View style={styles.venueDetails}>
                    <Text style={styles.venueDetail}>{venue.sport}</Text>
                    <Text style={styles.venueDetail}>•</Text>
                    <Text style={styles.venueDetail}>${venue.price}/hr</Text>
                    <Text style={styles.venueDetail}>•</Text>
                    <Text style={styles.venueDetail}>⭐ {venue.rating}</Text>
                  </View>
                  <Text style={styles.ownerInfo}>Owner ID: {venue.owner_id ? venue.owner_id.slice(0, 8) + '...' : 'N/A'}</Text>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteVenue(venue.id, venue.name);
                    }}
                  >
                    <Trash2 size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}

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
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  venueCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  venueInfo: {
    flex: 1,
  },
  venueName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  venueLocation: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginBottom: 8,
  },
  venueDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  venueDetail: {
    fontSize: 12,
    color: Colors.light.secondaryText,
  },
  ownerInfo: {
    fontSize: 12,
    color: Colors.light.secondaryText,
    fontFamily: 'monospace',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.light.secondaryText,
    fontSize: 14,
    marginTop: 32,
  },
  bottomSpacing: {
    height: 120,
  },
});
