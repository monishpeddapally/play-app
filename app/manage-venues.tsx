import { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Plus,
  Calendar,
  Clock,
  Trash2,
  ChevronRight,
  X,
  Check,
  Building2,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { trpc } from '@/lib/trpc';
import { TimeSlot } from '@/types';

const SAMPLE_TIMES = [
  '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
  '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM',
];

export default function ManageVenuesScreen() {
  const [selectedVenue, setSelectedVenue] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showBulkAddModal, setShowBulkAddModal] = useState(false);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);

  const venuesQuery = trpc.venues.getMyVenues.useQuery(undefined, {
    staleTime: 1000 * 60 * 5,
  });
  const slotsQuery = trpc.slots.getSlots.useQuery(
    { venueId: selectedVenue!, date: selectedDate },
    { 
      enabled: !!selectedVenue,
      staleTime: 1000 * 60 * 2,
    }
  );



  const bulkCreateSlotsMutation = trpc.slots.bulkCreateSlots.useMutation({
    onSuccess: () => {
      slotsQuery.refetch();
      setShowBulkAddModal(false);
      setSelectedTimes([]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', `${selectedTimes.length} slots created successfully`);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const updateSlotMutation = trpc.slots.updateSlot.useMutation({
    onSuccess: () => {
      slotsQuery.refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteSlotMutation = trpc.slots.deleteSlot.useMutation({
    onSuccess: () => {
      slotsQuery.refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const venues = venuesQuery.data || [];
  const slots = slotsQuery.data || [];

  const selectedVenueData = useMemo(() => {
    return venuesQuery.data?.find((v) => v.id === selectedVenue);
  }, [venuesQuery.data, selectedVenue]);



  const handleBulkCreate = () => {
    if (!selectedVenue || selectedTimes.length === 0) {
      Alert.alert('Missing Information', 'Please select at least one time slot');
      return;
    }

    bulkCreateSlotsMutation.mutate({
      venueId: selectedVenue,
      date: selectedDate,
      slots: selectedTimes.map((time) => ({ time, available: true })),
    });
  };

  const handleToggleAvailability = (slot: TimeSlot) => {
    if (!selectedVenue) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateSlotMutation.mutate({
      slotId: slot.id,
      venueId: selectedVenue,
      available: !slot.available,
    });
  };

  const handleDeleteSlot = (slot: TimeSlot) => {
    if (!selectedVenue) return;

    Alert.alert(
      'Delete Slot',
      `Are you sure you want to delete the ${slot.time} slot?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSlotMutation.mutate({
              slotId: slot.id,
              venueId: selectedVenue,
            });
          },
        },
      ]
    );
  };

  const handleTimeSelection = (time: string) => {
    const alreadyExists = slots.some((slot) => slot.time === time);
    if (alreadyExists) {
      Alert.alert('Already Exists', `A slot at ${time} already exists for this date`);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedTimes.includes(time)) {
      setSelectedTimes(selectedTimes.filter((t) => t !== time));
    } else {
      setSelectedTimes([...selectedTimes, time]);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const changeDate = (days: number) => {
    const currentDate = new Date(selectedDate + 'T00:00:00');
    currentDate.setDate(currentDate.getDate() + days);
    setSelectedDate(currentDate.toISOString().split('T')[0]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
        >
          <X color={Colors.light.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.title}>Manage Venues</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={venuesQuery.isRefetching}
            onRefresh={() => {
              venuesQuery.refetch();
              if (selectedVenue) slotsQuery.refetch();
            }}
          />
        }
      >
        {venuesQuery.isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : venues.length === 0 ? (
          <View style={styles.emptyState}>
            <Building2 color={Colors.light.secondaryText} size={64} />
            <Text style={styles.emptyTitle}>No Venues Yet</Text>
            <Text style={styles.emptyText}>
              You don&apos;t own any venues. Contact support to register your venue.
            </Text>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Venues</Text>
              {venues.map((venue) => (
                <TouchableOpacity
                  key={venue.id}
                  style={[
                    styles.venueCard,
                    selectedVenue === venue.id && styles.venueCardSelected,
                  ]}
                  onPress={() => {
                    setSelectedVenue(venue.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                >
                  <View style={styles.venueInfo}>
                    <Text style={styles.venueName}>{venue.name}</Text>
                    <Text style={styles.venueLocation}>{venue.location}</Text>
                    <View style={styles.venueMeta}>
                      <Text style={styles.venueSport}>{venue.sport}</Text>
                      <Text style={styles.venuePrice}>${venue.price}/hr</Text>
                    </View>
                  </View>
                  <ChevronRight
                    color={
                      selectedVenue === venue.id
                        ? Colors.light.primary
                        : Colors.light.secondaryText
                    }
                    size={20}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {selectedVenue && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionTitle}>Time Slots</Text>
                    <Text style={styles.sectionSubtitle}>
                      {selectedVenueData?.name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => {
                      setShowBulkAddModal(true);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Plus color="#FFFFFF" size={20} />
                  </TouchableOpacity>
                </View>

                <View style={styles.dateSelector}>
                  <TouchableOpacity
                    style={styles.dateNavButton}
                    onPress={() => changeDate(-1)}
                  >
                    <Text style={styles.dateNavText}>←</Text>
                  </TouchableOpacity>
                  <View style={styles.dateBadge}>
                    <Calendar color={Colors.light.primary} size={16} />
                    <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.dateNavButton}
                    onPress={() => changeDate(1)}
                  >
                    <Text style={styles.dateNavText}>→</Text>
                  </TouchableOpacity>
                </View>

                {slotsQuery.isLoading ? (
                  <View style={styles.slotsLoading}>
                    <ActivityIndicator color={Colors.light.primary} />
                  </View>
                ) : slots.length === 0 ? (
                  <View style={styles.emptySlots}>
                    <Clock color={Colors.light.secondaryText} size={48} />
                    <Text style={styles.emptySlotsText}>
                      No slots for this date
                    </Text>
                    <TouchableOpacity
                      style={styles.addFirstSlotButton}
                      onPress={() => setShowBulkAddModal(true)}
                    >
                      <Plus color={Colors.light.primary} size={18} />
                      <Text style={styles.addFirstSlotText}>Add Slots</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.slotsList}>
                    {slots
                      .sort((a, b) => {
                        const parseTime = (time: string) => {
                          const [t, period] = time.split(' ');
                          let [hour] = t.split(':').map(Number);
                          if (period === 'PM' && hour !== 12) hour += 12;
                          if (period === 'AM' && hour === 12) hour = 0;
                          return hour;
                        };
                        return parseTime(a.time) - parseTime(b.time);
                      })
                      .map((slot) => (
                        <View key={slot.id} style={styles.slotItem}>
                          <View style={styles.slotInfo}>
                            <Clock
                              color={
                                slot.available
                                  ? Colors.light.text
                                  : Colors.light.secondaryText
                              }
                              size={20}
                            />
                            <Text
                              style={[
                                styles.slotTime,
                                !slot.available && styles.slotTimeDisabled,
                              ]}
                            >
                              {slot.time}
                            </Text>
                            <View
                              style={[
                                styles.statusBadge,
                                slot.available
                                  ? styles.statusBadgeAvailable
                                  : styles.statusBadgeUnavailable,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusText,
                                  slot.available
                                    ? styles.statusTextAvailable
                                    : styles.statusTextUnavailable,
                                ]}
                              >
                                {slot.available ? 'Available' : 'Unavailable'}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.slotActions}>
                            <TouchableOpacity
                              style={styles.toggleButton}
                              onPress={() => handleToggleAvailability(slot)}
                            >
                              <Check
                                color={
                                  slot.available
                                    ? Colors.light.primary
                                    : Colors.light.secondaryText
                                }
                                size={18}
                              />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.deleteButton}
                              onPress={() => handleDeleteSlot(slot)}
                            >
                              <Trash2 color="#FF3B30" size={18} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                  </View>
                )}
              </View>
            )}

            <View style={styles.bottomSpacing} />
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showBulkAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowBulkAddModal(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Slots</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowBulkAddModal(false)}
            >
              <X color={Colors.light.text} size={24} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <Text style={styles.modalSubtitle}>
              Select time slots for {formatDate(selectedDate)}
            </Text>

            <View style={styles.timesGrid}>
              {SAMPLE_TIMES.map((time) => {
                const alreadyExists = slots.some((slot) => slot.time === time);
                const isSelected = selectedTimes.includes(time);

                return (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.timeChip,
                      isSelected && styles.timeChipSelected,
                      alreadyExists && styles.timeChipDisabled,
                    ]}
                    onPress={() => !alreadyExists && handleTimeSelection(time)}
                    disabled={alreadyExists}
                  >
                    <Text
                      style={[
                        styles.timeChipText,
                        isSelected && styles.timeChipTextSelected,
                        alreadyExists && styles.timeChipTextDisabled,
                      ]}
                    >
                      {time}
                    </Text>
                    {alreadyExists && (
                      <Text style={styles.existsBadge}>Exists</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalFooter}>
              <Text style={styles.selectionCount}>
                {selectedTimes.length} slot{selectedTimes.length !== 1 ? 's' : ''} selected
              </Text>
              <TouchableOpacity
                style={[
                  styles.bulkAddButton,
                  (selectedTimes.length === 0 || bulkCreateSlotsMutation.isPending) &&
                    styles.bulkAddButtonDisabled,
                ]}
                onPress={handleBulkCreate}
                disabled={selectedTimes.length === 0 || bulkCreateSlotsMutation.isPending}
              >
                {bulkCreateSlotsMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Plus color="#FFFFFF" size={20} />
                    <Text style={styles.bulkAddButtonText}>
                      Add {selectedTimes.length} Slot{selectedTimes.length !== 1 ? 's' : ''}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    textAlign: 'center',
    lineHeight: 24,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.light.secondaryText,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  venueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.light.card,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
  },
  venueCardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary + '08',
  },
  venueInfo: {
    flex: 1,
  },
  venueName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  venueLocation: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginBottom: 8,
  },
  venueMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  venueSport: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.primary,
    backgroundColor: Colors.light.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  venuePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 20,
  },
  dateNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  dateNavText: {
    fontSize: 20,
    color: Colors.light.text,
    fontWeight: '600',
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  slotsLoading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptySlots: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptySlotsText: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    marginTop: 12,
    marginBottom: 20,
  },
  addFirstSlotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.light.card,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  addFirstSlotText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  slotsList: {
    gap: 12,
  },
  slotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.light.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
  slotTimeDisabled: {
    color: Colors.light.secondaryText,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeAvailable: {
    backgroundColor: '#34C759' + '20',
  },
  statusBadgeUnavailable: {
    backgroundColor: '#FF3B30' + '20',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusTextAvailable: {
    color: '#34C759',
  },
  statusTextUnavailable: {
    color: '#FF3B30',
  },
  slotActions: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF3B30' + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSpacing: {
    height: 40,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    marginBottom: 24,
  },
  timesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.border,
    minWidth: 100,
    alignItems: 'center',
  },
  timeChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  timeChipDisabled: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E5E5EA',
    opacity: 0.5,
  },
  timeChipText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
  },
  timeChipTextSelected: {
    color: '#FFFFFF',
  },
  timeChipTextDisabled: {
    color: Colors.light.secondaryText,
  },
  existsBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  modalFooter: {
    marginTop: 32,
    paddingTop: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  selectionCount: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  bulkAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.light.primary,
    paddingVertical: 18,
    borderRadius: 14,
  },
  bulkAddButtonDisabled: {
    opacity: 0.5,
  },
  bulkAddButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
