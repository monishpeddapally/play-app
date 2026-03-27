import { useState, useMemo } from 'react';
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
import { useLocalSearchParams } from 'expo-router';
import { Calendar, Check } from 'lucide-react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase-client';
import Colors from '@/constants/colors';
import { safeHaptics, Haptics } from '@/lib/haptics';

interface Slot {
  id: string;
  venue_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
  price: number;
}

interface Venue {
  id: string;
  name: string;
  location: string;
  price: number;
}

interface TimeSlot {
  time: string;
  label: string;
}

export default function AdminVenueSlotsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  // Get today's date in local timezone, not UTC
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);

  // Generate all 1-hour time slots from 6:00 AM to 11:00 PM
  const allTimeSlots = useMemo(() => {
    const slots: TimeSlot[] = [];
    for (let hour = 6; hour < 23; hour++) {
      const timeString = `${hour.toString().padStart(2, '0')}:00`;
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const period = hour >= 12 ? 'PM' : 'AM';
      slots.push({
        time: timeString,
        label: `${displayHour}:00 ${period}`,
      });
    }
    return slots;
  }, []);

  // Fetch venue details
  const venueQuery = useQuery({
    queryKey: ['venue', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data as Venue;
    },
    enabled: !!id,
  });

  // Fetch slots for selected date
  const slotsQuery = useQuery({
    queryKey: ['admin-venue-slots', id, selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venue_slots')
        .select('*')
        .eq('venue_id', id)
        .eq('date', selectedDate)
        .order('start_time');

      if (error) throw error;
      return data as Slot[];
    },
    enabled: !!id && !!selectedDate,
  });

  // Check if a time slot exists in the database
  const getSlotForTime = (time: string): Slot | undefined => {
    return slotsQuery.data?.find((slot) => slot.start_time === time);
  };

  // Check if a time slot is in the past
  const isSlotInPast = (time: string): boolean => {
    const now = new Date();
    // Parse selected date in local timezone
    const [year, month, day] = selectedDate.split('-').map(Number);
    const slotDate = new Date(year, month - 1, day);
    const [hours, minutes] = time.split(':').map(Number);
    slotDate.setHours(hours, minutes, 0, 0);
    return slotDate < now;
  };

  // Toggle slot selection
  const toggleSlotSelection = (time: string) => {
    setSelectedSlots((prev) => {
      if (prev.includes(time)) {
        return prev.filter((t) => t !== time);
      } else {
        return [...prev, time];
      }
    });
  };

  // Calculate end time (1 hour after start)
  const getEndTime = (startTime: string): string => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + 60;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
  };

  // Save selected slots mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      // Create slots for all selected times
      const slotsToAdd = selectedSlots.map((time) => ({
        venue_id: id,
        date: selectedDate,
        start_time: time,
        end_time: getEndTime(time),
        is_available: true,
      }));

      const { error } = await supabase.from('venue_slots').insert(slotsToAdd);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-venue-slots', id, selectedDate] });
      setSelectedSlots([]);
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', `${selectedSlots.length} slot(s) created successfully`);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to create slots');
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Delete slot mutation
  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      const { error } = await supabase
        .from('venue_slots')
        .delete()
        .eq('id', slotId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-venue-slots', id, selectedDate] });
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to delete slot');
      safeHaptics.notification(Haptics.NotificationFeedbackType.Error);
    },
  });

  const formatDate = (dateString: string) => {
    // Parse the date string as local time, not UTC
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const changeDate = (days: number) => {
    // Parse current date in local timezone
    const [year, month, day] = selectedDate.split('-').map(Number);
    const currentDate = new Date(year, month - 1, day);
    currentDate.setDate(currentDate.getDate() + days);

    // Format back to YYYY-MM-DD using local date
    const newYear = currentDate.getFullYear();
    const newMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
    const newDay = String(currentDate.getDate()).padStart(2, '0');
    setSelectedDate(`${newYear}-${newMonth}-${newDay}`);
  };

  if (venueQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.venueName}>{venueQuery.data?.name}</Text>
          <Text style={styles.venueLocation}>{venueQuery.data?.location}</Text>
        </View>

        <View style={styles.dateSelector}>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              changeDate(-1);
            }}
          >
            <Text style={styles.dateButtonText}>←</Text>
          </TouchableOpacity>

          <View style={styles.dateDisplay}>
            <Calendar size={18} color={Colors.light.primary} />
            <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
          </View>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              changeDate(1);
            }}
          >
            <Text style={styles.dateButtonText}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Select Time Slots</Text>
          <Text style={styles.sectionSubtitle}>
            Tap to select 1-hour slots. Each slot will be bookable separately.
          </Text>

          {slotsQuery.isLoading ? (
            <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
          ) : (
            <View style={styles.slotsGrid}>
              {allTimeSlots.map((timeSlot) => {
                const existingSlot = getSlotForTime(timeSlot.time);
                const isSelected = selectedSlots.includes(timeSlot.time);
                const isBooked = existingSlot !== undefined;
                const isPast = isSlotInPast(timeSlot.time);
                const isDisabled = isBooked || isPast;

                return (
                  <TouchableOpacity
                    key={timeSlot.time}
                    style={[
                      styles.timeSlotButton,
                      isBooked && styles.timeSlotBooked,
                      isSelected && !isDisabled && styles.timeSlotSelected,
                      isPast && !isBooked && styles.timeSlotPast,
                    ]}
                    onPress={() => {
                      if (!isDisabled) {
                        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                        toggleSlotSelection(timeSlot.time);
                      }
                    }}
                    onLongPress={() => {
                      if (isBooked && existingSlot) {
                        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Heavy);
                        Alert.alert(
                          'Delete Slot',
                          `Remove ${timeSlot.label} slot?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () => deleteSlotMutation.mutate(existingSlot.id),
                            },
                          ]
                        );
                      }
                    }}
                    disabled={isDisabled}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        isBooked && styles.timeSlotBookedText,
                        isSelected && !isDisabled && styles.timeSlotSelectedText,
                        isPast && !isBooked && styles.timeSlotPastText,
                      ]}
                    >
                      {timeSlot.label}
                    </Text>
                    {isBooked && (
                      <View style={styles.bookedBadge}>
                        <Check size={14} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {selectedSlots.length > 0 && (
            <View style={styles.saveButtonContainer}>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={() => {
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
                  saveMutation.mutate();
                }}
              >
                <Text style={styles.saveButtonText}>
                  Create {selectedSlots.length} Slot{selectedSlots.length > 1 ? 's' : ''}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {slotsQuery.data && slotsQuery.data.length > 0 && (
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, styles.legendAvailable]} />
                <Text style={styles.legendText}>Available</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, styles.legendBooked]} />
                <Text style={styles.legendText}>Created (Long press to delete)</Text>
              </View>
            </View>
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
    paddingTop: 20,
    paddingBottom: 16,
  },
  venueName: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  venueLocation: {
    fontSize: 15,
    color: Colors.light.secondaryText,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.light.card,
    marginHorizontal: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  dateButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: 20,
    color: Colors.light.text,
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginBottom: 20,
    lineHeight: 20,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  timeSlotButton: {
    width: '31%',
    backgroundColor: Colors.light.card,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    position: 'relative',
  },
  timeSlotSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
    shadowColor: Colors.light.primary,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  timeSlotBooked: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  timeSlotPast: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    opacity: 0.5,
  },
  timeSlotText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  timeSlotSelectedText: {
    color: '#FFFFFF',
  },
  timeSlotBookedText: {
    color: '#FFFFFF',
  },
  timeSlotPastText: {
    color: '#9CA3AF',
  },
  bookedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonContainer: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  saveButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
  },
  legendAvailable: {
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.border,
  },
  legendBooked: {
    backgroundColor: '#059669',
  },
  legendText: {
    fontSize: 13,
    color: Colors.light.secondaryText,
  },
  bottomSpacing: {
    height: 120,
  },
});
