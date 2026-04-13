import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  X, ChevronDown, ChevronRight, MapPin, Minus, Plus,
  Clock, Calendar, Users, TrendingUp, DollarSign, FileText,
  Check,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { useQuery } from '@tanstack/react-query';
import { toLocalDateString } from '@/lib/date-utils';

import Colors from '@/constants/colors';
import { useGames } from '@/providers/GamesProvider';
import { supabase } from '@/lib/supabase-client';
import { useCustomAlert } from '@/components/CustomAlert';

const SPORTS = [
  { name: 'Pickleball', emoji: '\u{1F3D3}' },
  { name: 'Tennis', emoji: '\u{1F3BE}' },
  { name: 'Badminton', emoji: '\u{1F3F8}' },
  { name: 'Basketball', emoji: '\u{1F3C0}' },
  { name: 'Volleyball', emoji: '\u{1F3D0}' },
  { name: 'Racquetball', emoji: '\u{1F4A5}' },
  { name: 'Squash', emoji: '\u{1F7E0}' },
  { name: 'Table Tennis', emoji: '\u{1F3D3}' },
  { name: 'Swimming', emoji: '\u{1F3CA}' },
  { name: 'Rock Climbing', emoji: '\u{1F9D7}' },
];

const SKILL_LEVELS: Array<'beginner' | 'intermediate' | 'advanced'> = [
  'beginner', 'intermediate', 'advanced',
];

const SKILL_COLORS: Record<string, string> = {
  beginner: '#34C759',
  intermediate: '#FF9500',
  advanced: '#FF3B30',
};

const TIME_OPTIONS = [
  '06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM',
  '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM',
  '08:00 PM', '08:30 PM', '09:00 PM', '09:30 PM',
  '10:00 PM',
];

/** Convert "06:00 PM" to minutes since midnight */
const timeToMinutes = (t: string): number => {
  const match = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const generateDateOptions = () => {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = toLocalDateString(d);
    const dayName = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate().toString();
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    dates.push({ value: iso, dayName, dayNum, month });
  }
  return dates;
};

export default function CreateGameScreen() {
  const { createGame } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();
  const [venueId, setVenueId] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueLocation, setVenueLocation] = useState('');
  const [sport, setSport] = useState('Pickleball');
  const [date, setDate] = useState(toLocalDateString(new Date()));
  const [startTime, setStartTime] = useState('06:00 PM');
  const [endTime, setEndTime] = useState('07:00 PM');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [pricePerPlayer, setPricePerPlayer] = useState('');
  const [description, setDescription] = useState('');
  const [showVenuePicker, setShowVenuePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState<'start' | 'end' | null>(null);

  const venuesQuery = useQuery({
    queryKey: ['venues-for-game'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const venues = venuesQuery.data || [];
  const dateOptions = generateDateOptions();

  const validEndTimes = TIME_OPTIONS.filter(
    (t) => timeToMinutes(t) > timeToMinutes(startTime)
  );

  const handleStartTimeSelect = (t: string) => {
    setStartTime(t);
    const startMin = timeToMinutes(t);
    if (timeToMinutes(endTime) <= startMin) {
      const nextEnd = TIME_OPTIONS.find((opt) => timeToMinutes(opt) > startMin);
      if (nextEnd) setEndTime(nextEnd);
    }
    setShowTimePicker(null);
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleEndTimeSelect = (t: string) => {
    setEndTime(t);
    setShowTimePicker(null);
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCreate = async () => {
    if (!venueId) {
      showAlert('Select Venue', 'Please choose a venue for your game');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      showAlert('Invalid Time', 'End time must be after start time');
      return;
    }

    try {
      await createGame.mutateAsync({
        venue_id: venueId,
        sport,
        date,
        start_time: startTime,
        end_time: endTime,
        max_players: maxPlayers,
        skill_level: skillLevel,
        price_per_player: pricePerPlayer ? parseFloat(pricePerPlayer) : null,
        description: description || null,
      });

      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Game Created!', 'Players can now find and join your game.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to create game');
    }
  };

  const durationMinutes = timeToMinutes(endTime) - timeToMinutes(startTime);
  const durationLabel = durationMinutes >= 60
    ? `${Math.floor(durationMinutes / 60)}h${durationMinutes % 60 > 0 ? ` ${durationMinutes % 60}m` : ''}`
    : `${durationMinutes}m`;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <X color={Colors.light.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Game</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>

          {/* ── Venue ── */}
          <TouchableOpacity style={styles.venueSelector} onPress={() => setShowVenuePicker(true)}>
            <View style={[styles.venueIcon, venueId && styles.venueIconActive]}>
              <MapPin color={venueId ? '#FFFFFF' : Colors.light.secondaryText} size={20} />
            </View>
            <View style={styles.venueSelectorText}>
              <Text style={[styles.venueName, !venueId && styles.placeholderText]} numberOfLines={1}>
                {venueName || 'Select a venue'}
              </Text>
              {venueLocation ? (
                <Text style={styles.venueLocationText} numberOfLines={1}>{venueLocation}</Text>
              ) : null}
            </View>
            <ChevronRight color={Colors.light.secondaryText} size={20} />
          </TouchableOpacity>

          {/* ── Sport ── */}
          <Text style={styles.sectionLabel}>Sport</Text>
          <View style={styles.sportGrid}>
            {SPORTS.map((s) => (
              <TouchableOpacity
                key={s.name}
                style={[styles.sportCard, sport === s.name && styles.sportCardActive]}
                onPress={() => {
                  setSport(s.name);
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={styles.sportEmoji}>{s.emoji}</Text>
                <Text style={[styles.sportLabel, sport === s.name && styles.sportLabelActive]}>
                  {s.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Date ── */}
          <Text style={styles.sectionLabel}>Date</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateRow}
          >
            {dateOptions.map((d) => (
              <TouchableOpacity
                key={d.value}
                style={[styles.dateCard, date === d.value && styles.dateCardActive]}
                onPress={() => {
                  setDate(d.value);
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={[styles.dateDayName, date === d.value && styles.dateTextActive]}>
                  {d.dayName}
                </Text>
                <Text style={[styles.dateDayNum, date === d.value && styles.dateTextActive]}>
                  {d.dayNum}
                </Text>
                <Text style={[styles.dateMonth, date === d.value && styles.dateTextActive]}>
                  {d.month}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── Time ── */}
          <Text style={styles.sectionLabel}>Time</Text>
          <View style={styles.timeCard}>
            <TouchableOpacity
              style={styles.timeField}
              onPress={() => setShowTimePicker('start')}
            >
              <Text style={styles.timeFieldLabel}>Start</Text>
              <Text style={styles.timeFieldValue}>{startTime}</Text>
            </TouchableOpacity>

            <View style={styles.timeDivider}>
              <View style={styles.timeDot} />
              <View style={styles.timeLine} />
              <View style={styles.timeDot} />
              <Text style={styles.durationBadge}>{durationLabel}</Text>
            </View>

            <TouchableOpacity
              style={styles.timeField}
              onPress={() => setShowTimePicker('end')}
            >
              <Text style={styles.timeFieldLabel}>End</Text>
              <Text style={styles.timeFieldValue}>{endTime}</Text>
            </TouchableOpacity>
          </View>

          {/* ── Game Details ── */}
          <Text style={styles.sectionLabel}>Details</Text>
          <View style={styles.detailsCard}>
            {/* Players */}
            <View style={styles.detailRow}>
              <View style={styles.detailLeft}>
                <Users color={Colors.light.primary} size={18} />
                <Text style={styles.detailLabel}>Players</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => {
                    setMaxPlayers(Math.max(2, maxPlayers - 1));
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Minus color={Colors.light.text} size={16} />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{maxPlayers}</Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => {
                    setMaxPlayers(Math.min(20, maxPlayers + 1));
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Plus color={Colors.light.text} size={16} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.detailDivider} />

            {/* Skill Level */}
            <View style={styles.detailRow}>
              <View style={styles.detailLeft}>
                <TrendingUp color={Colors.light.primary} size={18} />
                <Text style={styles.detailLabel}>Level</Text>
              </View>
              <View style={styles.segmentedControl}>
                {SKILL_LEVELS.map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.segment,
                      skillLevel === level && {
                        backgroundColor: SKILL_COLORS[level] + '18',
                        borderColor: SKILL_COLORS[level],
                      },
                    ]}
                    onPress={() => {
                      setSkillLevel(level);
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        skillLevel === level && { color: SKILL_COLORS[level] },
                      ]}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.detailDivider} />

            {/* Price */}
            <View style={styles.detailRow}>
              <View style={styles.detailLeft}>
                <DollarSign color={Colors.light.primary} size={18} />
                <Text style={styles.detailLabel}>Cost per player</Text>
              </View>
              <View style={styles.priceField}>
                <Text style={styles.priceCurrency}>$</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="Free"
                  placeholderTextColor={Colors.light.secondaryText}
                  keyboardType="decimal-pad"
                  value={pricePerPlayer}
                  onChangeText={setPricePerPlayer}
                />
              </View>
            </View>
          </View>

          {/* ── Description ── */}
          <Text style={styles.sectionLabel}>Notes <Text style={styles.optionalTag}>optional</Text></Text>
          <TextInput
            style={styles.textArea}
            placeholder="Anything players should know..."
            placeholderTextColor={Colors.light.secondaryText}
            multiline
            numberOfLines={3}
            value={description}
            onChangeText={setDescription}
          />

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* ── Sticky CTA ── */}
        <View style={styles.ctaContainer}>
          <TouchableOpacity
            style={[styles.ctaButton, createGame.isPending && styles.ctaDisabled]}
            onPress={handleCreate}
            disabled={createGame.isPending}
          >
            {createGame.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.ctaText}>Create Game</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ── Venue Picker Modal ── */}
      <Modal visible={showVenuePicker} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Venue</Text>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setShowVenuePicker(false)}
            >
              <X color={Colors.light.text} size={20} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={venues}
            keyExtractor={(item: any) => item.id}
            contentContainerStyle={{ padding: 20 }}
            renderItem={({ item }: any) => (
              <TouchableOpacity
                style={[styles.venueItem, venueId === item.id && styles.venueItemActive]}
                onPress={() => {
                  setVenueId(item.id);
                  setVenueName(item.name);
                  setVenueLocation(item.location || '');
                  setShowVenuePicker(false);
                  safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.venueItemName}>{item.name}</Text>
                  <Text style={styles.venueItemLocation}>{item.location}</Text>
                </View>
                {venueId === item.id && (
                  <View style={styles.checkCircle}>
                    <Check color="#FFFFFF" size={14} />
                  </View>
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No venues available</Text>
            }
          />
        </SafeAreaView>
      </Modal>

      {/* ── Time Picker Modal ── */}
      <Modal
        visible={showTimePicker !== null}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {showTimePicker === 'start' ? 'Start Time' : 'End Time'}
            </Text>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setShowTimePicker(null)}
            >
              <X color={Colors.light.text} size={20} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={showTimePicker === 'start' ? TIME_OPTIONS : validEndTimes}
            keyExtractor={(item) => item}
            contentContainerStyle={{ padding: 20 }}
            renderItem={({ item }) => {
              const isSelected = showTimePicker === 'start'
                ? item === startTime
                : item === endTime;
              return (
                <TouchableOpacity
                  style={[styles.timeOption, isSelected && styles.timeOptionActive]}
                  onPress={() =>
                    showTimePicker === 'start'
                      ? handleStartTimeSelect(item)
                      : handleEndTimeSelect(item)
                  }
                >
                  <Text style={[styles.timeOptionText, isSelected && styles.timeOptionTextActive]}>
                    {item}
                  </Text>
                  {isSelected && (
                    <View style={styles.checkCircle}>
                      <Check color="#FFFFFF" size={14} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
      <AlertComponent />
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
    paddingVertical: 14,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  form: {
    paddingHorizontal: 20,
  },

  // ── Section label ──
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 24,
    marginBottom: 10,
  },
  optionalTag: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.light.border,
    textTransform: 'lowercase',
    letterSpacing: 0,
  },

  // ── Venue selector ──
  venueSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    marginTop: 4,
  },
  venueIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  venueIconActive: {
    backgroundColor: Colors.light.primary,
  },
  venueSelectorText: {
    flex: 1,
  },
  venueName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueLocationText: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  placeholderText: {
    color: Colors.light.secondaryText,
  },

  // ── Sport grid ──
  sportGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sportCard: {
    width: '23%',
    flexGrow: 1,
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  sportCardActive: {
    borderColor: Colors.light.primary,
    backgroundColor: '#E8F9F3',
  },
  sportEmoji: {
    fontSize: 22,
    marginBottom: 2,
  },
  sportLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.light.secondaryText,
    textAlign: 'center',
  },
  sportLabelActive: {
    color: Colors.light.primary,
  },

  // ── Date row ──
  dateRow: {
    gap: 8,
  },
  dateCard: {
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: 62,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dateCardActive: {
    borderColor: Colors.light.primary,
    backgroundColor: '#E8F9F3',
  },
  dateDayName: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.secondaryText,
    marginBottom: 2,
  },
  dateDayNum: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.light.secondaryText,
    marginTop: 1,
  },
  dateTextActive: {
    color: Colors.light.primary,
  },

  // ── Time card ──
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
  },
  timeField: {
    flex: 1,
    alignItems: 'center',
  },
  timeFieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  timeFieldValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  timeDivider: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  timeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.light.primary,
  },
  timeLine: {
    width: 1.5,
    height: 16,
    backgroundColor: Colors.light.border,
  },
  durationBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.light.primary,
    marginTop: 4,
  },

  // ── Details card ──
  detailsCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.light.text,
  },
  detailDivider: {
    height: 1,
    backgroundColor: Colors.light.background,
    marginHorizontal: 14,
  },

  // ── Stepper ──
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    minWidth: 24,
    textAlign: 'center',
  },

  // ── Segmented control ──
  segmentedControl: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },

  // ── Price field ──
  priceField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 36,
    minWidth: 80,
  },
  priceCurrency: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondaryText,
  },
  priceInput: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
    marginLeft: 2,
    padding: 0,
  },

  // ── Text area ──
  textArea: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 14,
    fontSize: 15,
    fontWeight: '500',
    color: Colors.light.text,
    minHeight: 72,
    textAlignVertical: 'top',
  },

  // ── Sticky CTA ──
  ctaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    paddingTop: 12,
    backgroundColor: Colors.light.background,
  },
  ctaButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaDisabled: {
    opacity: 0.6,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  // ── Modals ──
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
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  venueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  venueItemActive: {
    borderColor: Colors.light.primary,
    backgroundColor: '#E8F9F3',
  },
  venueItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueItemLocation: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  timeOptionActive: {
    borderColor: Colors.light.primary,
    backgroundColor: '#E8F9F3',
  },
  timeOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  timeOptionTextActive: {
    color: Colors.light.primary,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.light.secondaryText,
    fontSize: 15,
    paddingVertical: 40,
  },
});
