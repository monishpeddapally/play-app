import { useState, useMemo, useEffect } from 'react';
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
  TextInput,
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
  Search,
} from 'lucide-react-native';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString } from '@/lib/date-utils';
import Colors from '@/constants/colors';
import { trpc } from '@/lib/trpc';
import { useUser } from '@/providers/UserProvider';
import { TimeSlot } from '@/types';

function checkIsSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

const SAMPLE_TIMES = [
  '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
  '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM',
];

const MULTI_SPORT_OPTIONS = [
  'Pickleball', 'Tennis', 'Badminton', 'Basketball', 'Volleyball',
  'Racquetball', 'Squash', 'Table Tennis', 'Swimming', 'Rock Climbing',
];

function getEndTime(startTime: string): string {
  const [time, period] = startTime.split(' ');
  let [hour] = time.split(':').map(Number);
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  hour += 1;
  const newPeriod = hour >= 12 && hour < 24 ? 'PM' : 'AM';
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${displayHour}:00 ${newPeriod}`;
}

export default function ManageVenuesScreen() {
  const { user } = useUser();
  const isSuperAdmin = checkIsSuperAdmin(user?.role);
  const [selectedVenue, setSelectedVenue] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(toLocalDateString(new Date()));
  const [showBulkAddModal, setShowBulkAddModal] = useState(false);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [modalSport, setModalSport] = useState<string>('');
  const [sportFilter, setSportFilter] = useState<string>('All');

  const venuesQuery = isSuperAdmin 
    ? trpc.venues.getAllVenues.useQuery(undefined, {
        staleTime: 1000 * 60 * 5,
      })
    : trpc.venues.getMyVenues.useQuery(undefined, {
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
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', `${selectedTimes.length} slots created successfully`);
    },
    onError: (error) => {
      console.log('[Manage Venues] Bulk create error:', error.message);
      if (error.message.includes('logged in') || error.message.includes('UNAUTHORIZED')) {
        Alert.alert(
          'Session Expired',
          'Please sign out and sign back in to continue.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('Error', error.message);
      }
    },
  });

  const updateSlotMutation = trpc.slots.updateSlot.useMutation({
    onSuccess: () => {
      slotsQuery.refetch();
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteSlotMutation = trpc.slots.deleteSlot.useMutation({
    onSuccess: () => {
      slotsQuery.refetch();
      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const venues = useMemo(() => venuesQuery.data || [], [venuesQuery.data]);
  const slots = useMemo(() => slotsQuery.data || [], [slotsQuery.data]);

  const filteredVenues = useMemo(() => {
    if (!searchQuery.trim()) return venues;
    const query = searchQuery.toLowerCase();
    return venues.filter(v => 
      v.name.toLowerCase().includes(query) ||
      v.location.toLowerCase().includes(query) ||
      v.sport.toLowerCase().includes(query)
    );
  }, [venues, searchQuery]);

  const weekDates = useMemo(() => {
    const dates = [];
    const start = new Date(selectedDate + 'T00:00:00');
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      dates.push(toLocalDateString(date));
    }
    return dates;
  }, [selectedDate]);

  const selectedVenueData = useMemo(() => {
    return venuesQuery.data?.find((v) => v.id === selectedVenue);
  }, [venuesQuery.data, selectedVenue]);

  const isMultiSport = useMemo(() => {
    return selectedVenueData?.sport?.toLowerCase() === 'multi-sport';
  }, [selectedVenueData]);

  const filteredSlots = useMemo(() => {
    if (!isMultiSport || sportFilter === 'All') return slots;
    return slots.filter((s: any) => s.sport?.toLowerCase() === sportFilter.toLowerCase());
  }, [slots, isMultiSport, sportFilter]);

  const handleBulkCreate = async () => {
    if (!selectedVenue || selectedTimes.length === 0) {
      Alert.alert('Missing Information', 'Please select at least one time slot');
      return;
    }

    if (isMultiSport && !modalSport) {
      Alert.alert('Select Sport', 'Please select which sport these slots are for');
      return;
    }

    console.log('[Manage Venues] Creating slots');
    console.log('[Manage Venues] User:', user?.email, 'Role:', user?.role);
    console.log('[Manage Venues] Selected venue:', selectedVenue);
    console.log('[Manage Venues] Selected times:', selectedTimes.length);
    console.log('[Manage Venues] Sport:', modalSport || 'N/A');

    bulkCreateSlotsMutation.mutate({
      venueId: selectedVenue,
      date: selectedDate,
      ...(modalSport ? { sport: modalSport } : {}),
      slots: selectedTimes.map((time) => ({
        start_time: time,
        end_time: getEndTime(time),
        is_available: true,
      })),
    });
  };

  const handleToggleAvailability = (slot: TimeSlot) => {
    if (!selectedVenue) return;

    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
    updateSlotMutation.mutate({
      slotId: slot.id,
      venueId: selectedVenue,
      is_available: !slot.is_available,
    });
  };

  const handleBulkToggleAvailability = (available: boolean) => {
    if (!selectedVenue || selectedSlots.length === 0) return;

    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
    selectedSlots.forEach(slotId => {
      const slot = slots.find(s => s.id === slotId);
      if (slot) {
        updateSlotMutation.mutate({
          slotId,
          venueId: selectedVenue,
          is_available: available,
        });
      }
    });
    setSelectedSlots([]);
    setShowBulkActions(false);
  };

  const handleBulkDelete = () => {
    if (!selectedVenue || selectedSlots.length === 0) return;

    Alert.alert(
      'Delete Slots',
      `Are you sure you want to delete ${selectedSlots.length} slot(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            selectedSlots.forEach(slotId => {
              deleteSlotMutation.mutate({
                slotId,
                venueId: selectedVenue,
              });
            });
            setSelectedSlots([]);
            setShowBulkActions(false);
          },
        },
      ]
    );
  };

  const handleDeleteSlot = (slot: TimeSlot) => {
    if (!selectedVenue) return;

    Alert.alert(
      'Delete Slot',
      `Are you sure you want to delete the ${slot.start_time} slot?`,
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

  const toggleSlotSelection = (slotId: string) => {
    if (selectedSlots.includes(slotId)) {
      setSelectedSlots(selectedSlots.filter(id => id !== slotId));
    } else {
      setSelectedSlots([...selectedSlots, slotId]);
    }
  };

  const selectAllSlots = () => {
    if (selectedSlots.length === filteredSlots.length) {
      setSelectedSlots([]);
    } else {
      setSelectedSlots(filteredSlots.map((s: any) => s.id));
    }
  };

  useEffect(() => {
    if (selectedSlots.length > 0) {
      setShowBulkActions(true);
    } else {
      setShowBulkActions(false);
    }
  }, [selectedSlots]);

  const handleTimeSelection = (time: string) => {
    const alreadyExists = slots.some((slot: any) => {
      const timeMatch = slot.start_time === time || slot.time === time;
      if (isMultiSport && modalSport) {
        return timeMatch && slot.sport?.toLowerCase() === modalSport.toLowerCase();
      }
      return timeMatch;
    });
    if (alreadyExists) {
      Alert.alert('Already Exists', `A slot at ${time} already exists${modalSport ? ` for ${modalSport}` : ''} on this date`);
      return;
    }

    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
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
    setSelectedDate(toLocalDateString(currentDate));
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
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
            {venues.length > 3 && (
              <View style={styles.searchSection}>
                <View style={styles.searchInputContainer}>
                  <Search color={Colors.light.secondaryText} size={20} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search venues..."
                    placeholderTextColor={Colors.light.secondaryText}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
              </View>
            )}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Select Venue</Text>
                <Text style={styles.venueCount}>{filteredVenues.length} venue(s)</Text>
              </View>
              {filteredVenues.map((venue) => (
                <TouchableOpacity
                  key={venue.id}
                  style={[
                    styles.venueCard,
                    selectedVenue === venue.id && styles.venueCardSelected,
                  ]}
                  onPress={() => {
                    setSelectedVenue(venue.id);
                    setSelectedSlots([]);
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                >
                  <View style={styles.venueInfo}>
                    <Text style={styles.venueName}>{venue.name}</Text>
                    <Text style={styles.venueLocation}>{venue.location}</Text>
                    <View style={styles.venueMeta}>
                      <Text style={styles.venueSport}>{venue.sport}</Text>
                      <Text style={styles.venuePrice}>{venue.price === 0 ? 'Free w/ ID' : `$${venue.price}/hr`}</Text>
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
                      setModalSport('');
                      setShowBulkAddModal(true);
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Plus color="#FFFFFF" size={20} />
                  </TouchableOpacity>
                </View>

                {isMultiSport && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.sportFilterRow}
                  >
                    {['All', ...MULTI_SPORT_OPTIONS].map((sport) => (
                      <TouchableOpacity
                        key={sport}
                        style={[
                          styles.sportFilterChip,
                          sportFilter === sport && styles.sportFilterChipActive,
                        ]}
                        onPress={() => {
                          setSportFilter(sport);
                          safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                        }}
                      >
                        <Text
                          style={[
                            styles.sportFilterChipText,
                            sportFilter === sport && styles.sportFilterChipTextActive,
                          ]}
                        >
                          {sport}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}

                <View style={styles.viewModeSelector}>
                  <TouchableOpacity
                    style={[
                      styles.viewModeButton,
                      viewMode === 'day' && styles.viewModeButtonActive,
                    ]}
                    onPress={() => {
                      setViewMode('day');
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Text
                      style={[
                        styles.viewModeText,
                        viewMode === 'day' && styles.viewModeTextActive,
                      ]}
                    >
                      Day
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.viewModeButton,
                      viewMode === 'week' && styles.viewModeButtonActive,
                    ]}
                    onPress={() => {
                      setViewMode('week');
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Text
                      style={[
                        styles.viewModeText,
                        viewMode === 'week' && styles.viewModeTextActive,
                      ]}
                    >
                      Week
                    </Text>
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

                {viewMode === 'week' && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.weekDatesScroll}
                    contentContainerStyle={styles.weekDatesContent}
                  >
                    {weekDates.map((date) => {
                      const dateObj = new Date(date + 'T00:00:00');
                      const isToday = date === toLocalDateString(new Date());
                      const isSelected = date === selectedDate;
                      return (
                        <TouchableOpacity
                          key={date}
                          style={[
                            styles.weekDateChip,
                            isSelected && styles.weekDateChipSelected,
                          ]}
                          onPress={() => {
                            setSelectedDate(date);
                            setSelectedSlots([]);
                            safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                          }}
                        >
                          <Text
                            style={[
                              styles.weekDateDay,
                              isSelected && styles.weekDateDaySelected,
                            ]}
                          >
                            {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                          </Text>
                          <Text
                            style={[
                              styles.weekDateNumber,
                              isSelected && styles.weekDateNumberSelected,
                            ]}
                          >
                            {dateObj.getDate()}
                          </Text>
                          {isToday && !isSelected && (
                            <View style={styles.todayIndicator} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {slotsQuery.isLoading ? (
                  <View style={styles.slotsLoading}>
                    <ActivityIndicator color={Colors.light.primary} />
                  </View>
                ) : filteredSlots.length === 0 ? (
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
                  <>
                    {filteredSlots.length > 2 && (
                      <View style={styles.bulkActionsHeader}>
                        <TouchableOpacity
                          style={styles.selectAllButton}
                          onPress={selectAllSlots}
                        >
                          <Text style={styles.selectAllText}>
                            {selectedSlots.length === filteredSlots.length ? 'Deselect All' : 'Select All'}
                          </Text>
                        </TouchableOpacity>
                        {showBulkActions && (
                          <View style={styles.bulkActionsButtons}>
                            <TouchableOpacity
                              style={styles.bulkActionButton}
                              onPress={() => handleBulkToggleAvailability(true)}
                            >
                              <Check color="#34C759" size={16} />
                              <Text style={styles.bulkActionText}>Enable</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.bulkActionButton}
                              onPress={() => handleBulkToggleAvailability(false)}
                            >
                              <X color="#FF9500" size={16} />
                              <Text style={styles.bulkActionText}>Disable</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.bulkActionButton, styles.bulkDeleteButton]}
                              onPress={handleBulkDelete}
                            >
                              <Trash2 color="#FF3B30" size={16} />
                              <Text style={[styles.bulkActionText, styles.bulkDeleteText]}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    )}
                    <View style={styles.slotsList}>
                      {filteredSlots
                        .sort((a: any, b: any) => {
                          const parseTime = (time: string) => {
                            const [t, period] = time.split(' ');
                            let [hour] = t.split(':').map(Number);
                            if (period === 'PM' && hour !== 12) hour += 12;
                            if (period === 'AM' && hour === 12) hour = 0;
                            return hour;
                          };
                          return parseTime(a.time) - parseTime(b.time);
                        })
                        .map((slot) => {
                          const isSelected = selectedSlots.includes(slot.id);
                          return (
                          <TouchableOpacity
                            key={slot.id}
                            style={[
                              styles.slotItem,
                              isSelected && styles.slotItemSelected,
                            ]}
                            onLongPress={() => {
                              toggleSlotSelection(slot.id);
                              safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
                            }}
                            onPress={() => {
                              if (showBulkActions) {
                                toggleSlotSelection(slot.id);
                                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                              }
                            }}
                          >
                            {showBulkActions && (
                              <View
                                style={[
                                  styles.checkbox,
                                  isSelected && styles.checkboxSelected,
                                ]}
                              >
                                {isSelected && <Check color="#FFFFFF" size={16} />}
                              </View>
                            )}
                            <View style={styles.slotInfo}>
                              <Clock
                                color={
                                  slot.is_available
                                    ? Colors.light.text
                                    : Colors.light.secondaryText
                                }
                                size={20}
                              />
                              <Text
                                style={[
                                  styles.slotTime,
                                  !slot.is_available && styles.slotTimeDisabled,
                                ]}
                              >
                                {slot.start_time}
                              </Text>
                              {isMultiSport && slot.sport && (
                                <View style={styles.slotSportBadge}>
                                  <Text style={styles.slotSportBadgeText}>{slot.sport}</Text>
                                </View>
                              )}
                              <View
                                style={[
                                  styles.statusBadge,
                                  slot.is_available
                                    ? styles.statusBadgeAvailable
                                    : styles.statusBadgeUnavailable,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.statusText,
                                    slot.is_available
                                      ? styles.statusTextAvailable
                                      : styles.statusTextUnavailable,
                                  ]}
                                >
                                  {slot.is_available ? 'Available' : 'Unavailable'}
                                </Text>
                              </View>
                            </View>
                            {!showBulkActions && (
                              <View style={styles.slotActions}>
                                <TouchableOpacity
                                  style={styles.toggleButton}
                                  onPress={() => handleToggleAvailability(slot)}
                                >
                                  <Check
                                    color={
                                      slot.is_available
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
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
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

            {isMultiSport && (
              <View style={styles.modalSportSection}>
                <Text style={styles.modalSportLabel}>Sport *</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.modalSportChipsRow}
                >
                  {MULTI_SPORT_OPTIONS.map((sport) => (
                    <TouchableOpacity
                      key={sport}
                      style={[
                        styles.modalSportChip,
                        modalSport === sport && styles.modalSportChipActive,
                      ]}
                      onPress={() => {
                        setModalSport(sport);
                        safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                      }}
                    >
                      <Text
                        style={[
                          styles.modalSportChipText,
                          modalSport === sport && styles.modalSportChipTextActive,
                        ]}
                      >
                        {sport}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.timesGrid}>
              {SAMPLE_TIMES.map((time) => {
                const alreadyExists = slots.some((slot: any) => {
                  const timeMatch = slot.start_time === time || slot.time === time;
                  if (isMultiSport && modalSport) {
                    return timeMatch && slot.sport?.toLowerCase() === modalSport.toLowerCase();
                  }
                  return timeMatch;
                });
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
                {selectedTimes.length} slot{selectedTimes.length !== 1 ? 's' : ''} selected{modalSport ? ` for ${modalSport}` : ''}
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
    fontWeight: '700' as const,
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
    fontWeight: '700' as const,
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
  searchSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.light.text,
  },
  venueCount: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.light.secondaryText,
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
    fontWeight: '700' as const,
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
    fontWeight: '700' as const,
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
    fontWeight: '600' as const,
    color: Colors.light.primary,
    backgroundColor: Colors.light.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  venuePrice: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.light.text,
  },
  viewModeSelector: {
    flexDirection: 'row',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  viewModeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  viewModeButtonActive: {
    backgroundColor: Colors.light.primary,
  },
  viewModeText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.light.secondaryText,
  },
  viewModeTextActive: {
    color: '#FFFFFF',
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
    fontWeight: '600' as const,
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
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  weekDatesScroll: {
    marginBottom: 20,
  },
  weekDatesContent: {
    gap: 8,
    paddingHorizontal: 2,
  },
  weekDateChip: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.card,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
    minWidth: 60,
  },
  weekDateChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  weekDateDay: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.light.secondaryText,
    marginBottom: 4,
  },
  weekDateDaySelected: {
    color: '#FFFFFF',
  },
  weekDateNumber: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.light.text,
  },
  weekDateNumberSelected: {
    color: '#FFFFFF',
  },
  todayIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.primary,
    marginTop: 4,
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
    fontWeight: '600' as const,
    color: Colors.light.primary,
  },
  bulkActionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  selectAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.light.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  selectAllText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  bulkActionsButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  bulkActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.light.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  bulkDeleteButton: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FF3B30',
  },
  bulkActionText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  bulkDeleteText: {
    color: '#FF3B30',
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
  slotItemSelected: {
    backgroundColor: Colors.light.primary + '10',
    borderColor: Colors.light.primary,
    borderWidth: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  slotInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  slotTime: {
    fontSize: 16,
    fontWeight: '600' as const,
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
    fontWeight: '700' as const,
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
    fontWeight: '700' as const,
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
    fontWeight: '600' as const,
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
    fontWeight: '700' as const,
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
    fontWeight: '600' as const,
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
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  sportFilterRow: {
    paddingBottom: 16,
    gap: 8,
  },
  sportFilterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  sportFilterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  sportFilterChipText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  sportFilterChipTextActive: {
    color: '#FFFFFF',
  },
  slotSportBadge: {
    backgroundColor: Colors.light.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  slotSportBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.light.primary,
  },
  modalSportSection: {
    marginBottom: 20,
  },
  modalSportLabel: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.light.text,
    marginBottom: 12,
  },
  modalSportChipsRow: {
    gap: 8,
  },
  modalSportChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.border,
  },
  modalSportChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  modalSportChipText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.light.text,
  },
  modalSportChipTextActive: {
    color: '#FFFFFF',
  },
});
