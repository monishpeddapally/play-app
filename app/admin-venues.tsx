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
import { ChevronLeft, Plus, Edit, Trash2 } from 'lucide-react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase-client';
import Colors from '@/constants/colors';
import * as Haptics from 'expo-haptics';

export default function AdminVenuesScreen() {
  const queryClient = useQueryClient();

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
      // Delete all slots for this venue first
      await supabase
        .from('venue_slots')
        .delete()
        .eq('venue_id', venueId);

      // Then delete the venue
      const { error } = await supabase
        .from('venues')
        .delete()
        .eq('id', venueId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-venues'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Venue deleted successfully');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to delete venue');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ChevronLeft size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage All Venues</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              All Venues ({venuesQuery.data?.length || 0})
            </Text>
          </View>

          {venuesQuery.isLoading ? (
            <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
          ) : venuesQuery.data?.length === 0 ? (
            <Text style={styles.emptyText}>No venues found</Text>
          ) : (
            venuesQuery.data?.map((venue) => (
              <View key={venue.id} style={styles.venueCard}>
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
                    onPress={() => handleDeleteVenue(venue.id, venue.name)}
                  >
                    <Trash2 size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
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
});
