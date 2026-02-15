import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, Plus, Trash2, Calendar } from 'lucide-react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toLocalDateString } from '@/lib/date-utils';
import { supabase } from '@/lib/supabase-client';
import Colors from '@/constants/colors';
import { useUser } from '@/providers/UserProvider';
import { safeHaptics, Haptics } from '@/lib/haptics';

export default function ManageSlotsScreen() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(toLocalDateString(new Date()));

  // Fetch venues owned by this user
  const venuesQuery = useQuery({
    queryKey: ['my-venues', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .eq('owner_id', user.id)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  const [selectedVenue, setSelectedVenue] = useState<string | null>(null);

  // Fetch slots for selected venue and date
  const slotsQuery = useQuery({
    queryKey: ['venue-slots', selectedVenue, selectedDate],
    queryFn: async () => {
      if (!selectedVenue) return [];
      const { data, error } = await supabase
        .from('venue_slots')
        .select('*')
        .eq('venue_id', selectedVenue)
        .eq('date', selectedDate)
        .order('start_time');

      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedVenue,
  });

  const addSlotMutation = useMutation({
    mutationFn: async (time: string) => {
      if (!selectedVenue) throw new Error('No venue selected');

      // Calculate end time (1 hour after start time)
      const [hours, minutes] = time.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes + 60;
      const endHours = Math.floor(totalMinutes / 60);
      const endMinutes = totalMinutes % 60;
      const end_time = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;

      const { data, error } = await supabase
        .from('venue_slots')
        .insert({
          venue_id: selectedVenue,
          date: selectedDate,
          start_time: time,
          end_time,
          is_available: true,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venue-slots', selectedVenue, selectedDate] });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to add slot');
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      const { error } = await supabase
        .from('venue_slots')
        .delete()
        .eq('id', slotId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venue-slots', selectedVenue, selectedDate] });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to delete slot');
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
    },
  });

  const toggleSlotAvailability = useMutation({
    mutationFn: async ({ slotId, is_available }: { slotId: string; is_available: boolean }) => {
      const { error } = await supabase
        .from('venue_slots')
        .update({ is_available })
        .eq('id', slotId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venue-slots', selectedVenue, selectedDate] });
      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
    },
  });

  const handleAddSlot = () => {
    Alert.prompt(
      'Add Time Slot',
      'Enter time (HH:MM format, e.g., 09:00)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (time: string | undefined) => {
            if (time && /^\d{2}:\d{2}$/.test(time)) {
              addSlotMutation.mutate(time);
            } else {
              Alert.alert('Invalid Time', 'Please enter time in HH:MM format');
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    Alert.alert(
      'Delete Slot',
      'Are you sure you want to delete this slot?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteSlotMutation.mutate(slotId),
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
        <Text style={styles.headerTitle}>Manage Slots</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Venue Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Venue</Text>
          {venuesQuery.isLoading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : venuesQuery.data?.length === 0 ? (
            <Text style={styles.emptyText}>No venues found</Text>
          ) : (
            venuesQuery.data?.map((venue) => (
              <TouchableOpacity
                key={venue.id}
                style={[
                  styles.venueCard,
                  selectedVenue === venue.id && styles.venueCardSelected,
                ]}
                onPress={() => setSelectedVenue(venue.id)}
              >
                <Text style={[
                  styles.venueName,
                  selectedVenue === venue.id && styles.venueNameSelected,
                ]}>
                  {venue.name}
                </Text>
                <Text style={styles.venueLocation}>{venue.location}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Date Selection */}
        {selectedVenue && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Date</Text>
            <View style={styles.dateSelector}>
              <Calendar size={20} color={Colors.light.primary} />
              <Text style={styles.dateText}>{selectedDate}</Text>
            </View>
          </View>
        )}

        {/* Slots Management */}
        {selectedVenue && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Time Slots</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAddSlot}
              >
                <Plus size={20} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Add Slot</Text>
              </TouchableOpacity>
            </View>

            {slotsQuery.isLoading ? (
              <ActivityIndicator color={Colors.light.primary} />
            ) : slotsQuery.data?.length === 0 ? (
              <Text style={styles.emptyText}>No slots for this date</Text>
            ) : (
              slotsQuery.data?.map((slot) => (
                <View key={slot.id} style={styles.slotCard}>
                  <View style={styles.slotInfo}>
                    <Text style={styles.slotTime}>{slot.start_time}</Text>
                    <TouchableOpacity
                      style={[
                        styles.availabilityBadge,
                        !slot.is_available && styles.unavailableBadge,
                      ]}
                      onPress={() => toggleSlotAvailability.mutate({
                        slotId: slot.id,
                        is_available: !slot.is_available,
                      })}
                    >
                      <Text style={[
                        styles.availabilityText,
                        !slot.is_available && styles.unavailableText,
                      ]}>
                        {slot.is_available ? 'Available' : 'Unavailable'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteSlot(slot.id)}
                    style={styles.deleteButton}
                  >
                    <Trash2 size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}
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
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 12,
  },
  venueCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  venueCardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: '#F0F9FF',
  },
  venueName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  venueNameSelected: {
    color: Colors.light.primary,
  },
  venueLocation: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    gap: 12,
  },
  dateText: {
    fontSize: 16,
    color: Colors.light.text,
    fontWeight: '500',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
  },
  slotInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  slotTime: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  availabilityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#10B981',
  },
  unavailableBadge: {
    backgroundColor: '#EF4444',
  },
  availabilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  unavailableText: {
    color: '#FFFFFF',
  },
  deleteButton: {
    padding: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.light.secondaryText,
    fontSize: 14,
    marginTop: 16,
  },
});
