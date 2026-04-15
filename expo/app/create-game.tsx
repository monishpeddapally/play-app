import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  FlatList,
  Switch,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  X, ChevronDown, MapPin, Minus, Plus,
  Clock, Calendar, Users, Check,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString } from '@/lib/date-utils';

import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { CricketFormat, BallType } from '@/types';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
};

const CRICKET_FORMATS: {
  name: CricketFormat;
  overs: number | null;
  players: number;
  subtitle: string;
  ballDefault: BallType;
  emoji: string;
}[] = [
  { name: 'T20', overs: 20, players: 11, subtitle: '20 overs · 11-a-side', ballDefault: 'Tennis', emoji: '🏏' },
  { name: 'T10', overs: 10, players: 8, subtitle: '10 overs · 8-a-side', ballDefault: 'Tennis', emoji: '⚡' },
  { name: 'Box Cricket', overs: 6, players: 6, subtitle: '6 overs · 6-a-side', ballDefault: 'Tape', emoji: '📦' },
  { name: 'Tape Ball', overs: 15, players: 8, subtitle: '15 overs · 8-a-side', ballDefault: 'Tape', emoji: '🎾' },
  { name: 'Net Session', overs: null, players: 6, subtitle: 'Practice · Open', ballDefault: 'Tennis', emoji: '🥅' },
  { name: 'Custom', overs: null, players: 11, subtitle: 'Set your own rules', ballDefault: 'Tennis', emoji: '⚙️' },
];

// Popular PNW cricket venues — shown as autocomplete suggestions
const PNW_VENUES: { name: string; address: string; city: string }[] = [
  // Seattle / Eastside
  { name: 'Marymoor Park', address: '6046 W Lake Sammamish Pkwy NE, Redmond, WA 98052', city: 'Redmond' },
  { name: 'Robinswood Park', address: '14829 SE 18th Pl, Bellevue, WA 98007', city: 'Bellevue' },
  { name: 'Klahanie Park', address: '25000 SE Klahanie Blvd, Issaquah, WA 98027', city: 'Issaquah' },
  { name: 'Perrigo Park', address: '9011 196th Ave NE, Redmond, WA 98053', city: 'Redmond' },
  { name: 'Grass Lawn Park', address: '7031 148th Ave NE, Redmond, WA 98052', city: 'Redmond' },
  { name: 'Sammamish State Park', address: '20606 SE 56th St, Issaquah, WA 98027', city: 'Issaquah' },
  { name: 'Forsgren Park', address: '23709 Carter Rd, Bothell, WA 98021', city: 'Bothell' },
  { name: 'Ingraham High School', address: '1819 N 135th St, Seattle, WA 98133', city: 'Seattle' },
  { name: 'Eastlake High School', address: '400 228th Ave NE, Sammamish, WA 98074', city: 'Sammamish' },
  { name: 'Tollgate Farm Park', address: '8712 312th Ave NE, Carnation, WA 98014', city: 'Carnation' },
  { name: 'Bellevue Redmond Indoor Cricket', address: '5100 192nd Pl NE, Redmond, WA 98074', city: 'Redmond' },
  { name: 'Woodinville High School', address: '19819 136th Ave NE, Woodinville, WA 98072', city: 'Woodinville' },
  { name: 'Kentwood High School', address: '25800 164th Ave SE, Covington, WA 98042', city: 'Covington' },
  { name: 'Monroe High School', address: '17001 Tester Rd, Monroe, WA 98272', city: 'Monroe' },
  { name: 'Mt. Si High School', address: '8651 Meadowbrook Way SE, Snoqualmie, WA 98065', city: 'Snoqualmie' },
  { name: 'Cougar Mountain Middle School', address: '929 NW Talus Dr, Issaquah, WA 98027', city: 'Issaquah' },
  // Portland / Oregon
  { name: 'PCC Rock Creek', address: '17705 NW Springville Rd, Portland, OR 97229', city: 'Portland' },
  { name: 'Wingham Farms', address: 'Banks, OR 97106', city: 'Banks' },
  { name: 'THPRD Cricket Ground', address: 'Beaverton, OR 97005', city: 'Beaverton' },
  { name: 'Delta Park', address: '10940 N Denver Ave, Portland, OR 97217', city: 'Portland' },
];

const BALL_TYPE_OPTIONS: { name: BallType; emoji: string }[] = [
  { name: 'Leather', emoji: '🔴' },
  { name: 'Tennis', emoji: '🟡' },
  { name: 'Tape', emoji: '⚪' },
  { name: 'Cork', emoji: '🟠' },
];

const SKILL_LEVELS: Array<'beginner' | 'intermediate' | 'advanced'> = [
  'beginner', 'intermediate', 'advanced',
];

const SKILL_COLORS: Record<string, string> = {
  beginner: '#34C759',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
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
  for (let i = 0; i < 14; i++) {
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

  const [format, setFormat] = useState<CricketFormat>('T20');
  const [customOvers, setCustomOvers] = useState(20);
  const [playersPerSide, setPlayersPerSide] = useState(11);
  const [openSlots, setOpenSlots] = useState(20);
  const [ballType, setBallType] = useState<BallType>('Tennis');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false);

  // Filter venues based on typed text
  const venueSuggestions = venueName.trim().length >= 2
    ? PNW_VENUES.filter((v) =>
        v.name.toLowerCase().includes(venueName.toLowerCase()) ||
        v.city.toLowerCase().includes(venueName.toLowerCase())
      ).slice(0, 5)
    : [];
  const [date, setDate] = useState(toLocalDateString(new Date()));
  const [startTime, setStartTime] = useState('09:00 AM');
  const [endTime, setEndTime] = useState('12:00 PM');
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [description, setDescription] = useState('');
  const [equipmentAvailable, setEquipmentAvailable] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState<'start' | 'end' | null>(null);

  const dateOptions = generateDateOptions();
  const validEndTimes = TIME_OPTIONS.filter((t) => timeToMinutes(t) > timeToMinutes(startTime));

  // When format changes, update defaults
  const handleFormatChange = (f: CricketFormat) => {
    setFormat(f);
    const fmt = CRICKET_FORMATS.find(c => c.name === f);
    if (fmt) {
      if (fmt.overs) setCustomOvers(fmt.overs);
      setPlayersPerSide(fmt.players);
      setOpenSlots(fmt.players * 2 - 1); // minus the host
      setBallType(fmt.ballDefault);
    }
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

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

  const handleCreate = async () => {
    if (!venueName.trim()) {
      showAlert('Venue Required', 'Please enter a venue name');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      showAlert('Invalid Time', 'End time must be after start time');
      return;
    }

    try {
      const totalPlayers = playersPerSide * 2;
      await createGame.mutateAsync({
        venue_name: venueName.trim(),
        venue_address: venueAddress.trim() || undefined,
        sport: 'Cricket',
        format,
        custom_overs: customOvers,
        players_per_side: playersPerSide,
        ball_type: ballType,
        date,
        start_time: startTime,
        end_time: endTime,
        max_players: totalPlayers,
        spots_total: openSlots + 1, // +1 for host
        skill_level: skillLevel,
        description: description || null,
        equipment_provided: equipmentAvailable ? ['Bats', 'Pads', 'Gloves'] : undefined,
        equipment_required: !equipmentAvailable,
      });

      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Game Created!', 'Players can now request to join your game.', [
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <X color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Host a Game</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {/* Format — 2 per row grid */}
          <Text style={styles.sectionLabel}>Format</Text>
          <View style={styles.formatGrid}>
            {CRICKET_FORMATS.map((f) => {
              const isActive = format === f.name;
              return (
                <TouchableOpacity
                  key={f.name}
                  style={[styles.formatCard, isActive && styles.formatCardActive]}
                  onPress={() => handleFormatChange(f.name)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.formatCardTitle, isActive && styles.formatCardTitleActive]}>
                    {f.emoji}  {f.name}
                  </Text>
                  <Text style={[styles.formatCardSubtitle, isActive && styles.formatCardSubtitleActive]}>
                    {f.subtitle}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Overs — always show for Custom, hide for Net Session, show (editable) for others */}
          {format !== 'Net Session' && (
            <>
              <Text style={styles.sectionLabel}>Overs</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setCustomOvers(Math.max(1, customOvers - 1))}>
                  <Minus color={DARK.text} size={16} />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{customOvers}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setCustomOvers(Math.min(50, customOvers + 1))}>
                  <Plus color={DARK.text} size={16} />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Players Per Side */}
          <Text style={styles.sectionLabel}>Players Per Side</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setPlayersPerSide(Math.max(2, playersPerSide - 1))}>
              <Minus color={DARK.text} size={16} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{playersPerSide}</Text>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setPlayersPerSide(Math.min(15, playersPerSide + 1))}>
              <Plus color={DARK.text} size={16} />
            </TouchableOpacity>
          </View>

          {/* Open Slots */}
          <Text style={styles.sectionLabel}>Open Slots Available</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setOpenSlots(Math.max(1, openSlots - 1))}>
              <Minus color={DARK.text} size={16} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{openSlots}</Text>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setOpenSlots(Math.min(playersPerSide * 2 - 1, openSlots + 1))}>
              <Plus color={DARK.text} size={16} />
            </TouchableOpacity>
            <Text style={styles.stepHint}>of {playersPerSide * 2} total</Text>
          </View>

          {/* Ball Type */}
          <Text style={styles.sectionLabel}>Ball Type</Text>
          <View style={styles.chipRow}>
            {BALL_TYPE_OPTIONS.map((b) => (
              <TouchableOpacity
                key={b.name}
                style={[styles.chip, ballType === b.name && styles.chipActive]}
                onPress={() => { setBallType(b.name); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={[styles.chipText, ballType === b.name && styles.chipTextActive]}>{b.emoji} {b.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Venue */}
          <Text style={styles.sectionLabel}>Venue</Text>
          <View style={{ zIndex: 10 }}>
            <TextInput
              style={styles.input}
              placeholder="Search or type a venue..."
              placeholderTextColor={DARK.secondaryText}
              value={venueName}
              onChangeText={(text) => {
                setVenueName(text);
                setShowVenueSuggestions(true);
              }}
              onFocus={() => setShowVenueSuggestions(true)}
            />
            {showVenueSuggestions && venueSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {venueSuggestions.map((v) => (
                  <TouchableOpacity
                    key={v.name}
                    style={styles.suggestionRow}
                    onPress={() => {
                      setVenueName(v.name);
                      setVenueAddress(v.address);
                      setShowVenueSuggestions(false);
                      Keyboard.dismiss();
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <MapPin color={DARK.green} size={16} />
                    <View style={styles.suggestionText}>
                      <Text style={styles.suggestionName}>{v.name}</Text>
                      <Text style={styles.suggestionAddress} numberOfLines={1}>{v.city} · {v.address}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            placeholder="Address (optional)"
            placeholderTextColor={DARK.secondaryText}
            value={venueAddress}
            onChangeText={setVenueAddress}
          />

          {/* Date */}
          <Text style={styles.sectionLabel}>Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {dateOptions.map((d) => (
              <TouchableOpacity
                key={d.value}
                style={[styles.dateCard, date === d.value && styles.dateCardActive]}
                onPress={() => { setDate(d.value); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={[styles.dateDayName, date === d.value && styles.dateTextActive]}>{d.dayName}</Text>
                <Text style={[styles.dateDayNum, date === d.value && styles.dateTextActive]}>{d.dayNum}</Text>
                <Text style={[styles.dateMonth, date === d.value && styles.dateTextActive]}>{d.month}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Time */}
          <Text style={styles.sectionLabel}>Time</Text>
          <View style={styles.timeCard}>
            <TouchableOpacity style={styles.timeField} onPress={() => setShowTimePicker('start')}>
              <Text style={styles.timeFieldLabel}>Start</Text>
              <Text style={styles.timeFieldValue}>{startTime}</Text>
            </TouchableOpacity>
            <View style={styles.timeDivider}>
              <View style={styles.timeDot} />
              <View style={styles.timeLine} />
              <View style={styles.timeDot} />
              <Text style={styles.durationBadge}>{durationLabel}</Text>
            </View>
            <TouchableOpacity style={styles.timeField} onPress={() => setShowTimePicker('end')}>
              <Text style={styles.timeFieldLabel}>End</Text>
              <Text style={styles.timeFieldValue}>{endTime}</Text>
            </TouchableOpacity>
          </View>

          {/* Skill Level */}
          <Text style={styles.sectionLabel}>Skill Level</Text>
          <View style={styles.chipRow}>
            {SKILL_LEVELS.map((level) => (
              <TouchableOpacity
                key={level}
                style={[styles.chip, skillLevel === level && { backgroundColor: SKILL_COLORS[level] + '20', borderColor: SKILL_COLORS[level] }]}
                onPress={() => { setSkillLevel(level); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={[styles.chipText, skillLevel === level && { color: SKILL_COLORS[level] }]}>
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Equipment Toggle */}
          <Text style={styles.sectionLabel}>Equipment</Text>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Equipment available to share</Text>
            <Switch
              value={equipmentAvailable}
              onValueChange={setEquipmentAvailable}
              trackColor={{ false: DARK.cardBorder, true: DARK.green + '60' }}
              thumbColor={equipmentAvailable ? DARK.green : '#666'}
              ios_backgroundColor={DARK.cardBorder}
            />
          </View>

          {/* Notes */}
          <Text style={styles.sectionLabel}>Notes <Text style={styles.optionalTag}>optional</Text></Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Anything players should know..."
            placeholderTextColor={DARK.secondaryText}
            multiline
            numberOfLines={3}
            value={description}
            onChangeText={setDescription}
          />

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Sticky CTA */}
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

      {/* Time Picker Modal */}
      <Modal visible={showTimePicker !== null} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {showTimePicker === 'start' ? 'Start Time' : 'End Time'}
            </Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowTimePicker(null)}>
              <X color={DARK.text} size={20} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={showTimePicker === 'start' ? TIME_OPTIONS : validEndTimes}
            keyExtractor={(item) => item}
            contentContainerStyle={{ padding: 20 }}
            renderItem={({ item }) => {
              const isSelected = showTimePicker === 'start' ? item === startTime : item === endTime;
              return (
                <TouchableOpacity
                  style={[styles.timeOption, isSelected && styles.timeOptionActive]}
                  onPress={() => {
                    if (showTimePicker === 'start') handleStartTimeSelect(item);
                    else { setEndTime(item); setShowTimePicker(null); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }
                  }}
                >
                  <Text style={[styles.timeOptionText, isSelected && styles.timeOptionTextActive]}>{item}</Text>
                  {isSelected && (
                    <View style={styles.checkCircle}><Check color="#FFFFFF" size={14} /></View>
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
  container: { flex: 1, backgroundColor: DARK.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
  },
  closeButton: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: DARK.card,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: DARK.text },
  form: { paddingHorizontal: 20 },
  sectionLabel: {
    fontSize: 13, fontWeight: '700', color: DARK.secondaryText,
    textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 22, marginBottom: 10,
  },
  optionalTag: {
    fontSize: 11, fontWeight: '500', color: DARK.cardBorder,
    textTransform: 'lowercase', letterSpacing: 0,
  },
  formatGrid: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between',
    rowGap: 10,
  },
  formatCard: {
    width: '48%',
    backgroundColor: DARK.card, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: DARK.cardBorder,
  },
  formatCardActive: {
    borderColor: DARK.green, backgroundColor: DARK.green + '12',
  },
  formatCardTitle: {
    fontSize: 15, fontWeight: '700', color: DARK.text, marginBottom: 3,
  },
  formatCardTitleActive: { color: DARK.green },
  formatCardSubtitle: {
    fontSize: 12, fontWeight: '500', color: DARK.secondaryText,
  },
  formatCardSubtitleActive: { color: DARK.green + 'AA' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
    backgroundColor: DARK.card, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  chipActive: { backgroundColor: DARK.green + '20', borderColor: DARK.green },
  chipText: { fontSize: 13, fontWeight: '600', color: DARK.secondaryText },
  chipTextActive: { color: DARK.green },
  stepperRow: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: DARK.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  stepBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: DARK.bg,
    justifyContent: 'center', alignItems: 'center',
  },
  stepValue: { fontSize: 22, fontWeight: '700', color: DARK.text, minWidth: 36, textAlign: 'center' },
  stepHint: { fontSize: 13, color: DARK.secondaryText, marginLeft: 8 },
  input: {
    backgroundColor: DARK.card, borderRadius: 14, padding: 14,
    fontSize: 15, fontWeight: '500', color: DARK.text, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  suggestionsContainer: {
    backgroundColor: DARK.card, borderRadius: 12, marginTop: 6,
    borderWidth: 1, borderColor: DARK.cardBorder, overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14,
    borderBottomWidth: 1, borderBottomColor: DARK.cardBorder,
  },
  suggestionText: { marginLeft: 10, flex: 1 },
  suggestionName: { fontSize: 15, fontWeight: '600', color: DARK.text },
  suggestionAddress: { fontSize: 12, color: DARK.secondaryText, marginTop: 2 },
  dateCard: {
    alignItems: 'center', backgroundColor: DARK.card, borderRadius: 14,
    paddingVertical: 10, paddingHorizontal: 14, minWidth: 62,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  dateCardActive: { borderColor: DARK.green, backgroundColor: DARK.green + '15' },
  dateDayName: { fontSize: 11, fontWeight: '600', color: DARK.secondaryText, marginBottom: 2 },
  dateDayNum: { fontSize: 20, fontWeight: '700', color: DARK.text },
  dateMonth: { fontSize: 11, fontWeight: '500', color: DARK.secondaryText, marginTop: 1 },
  dateTextActive: { color: DARK.green },
  timeCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: DARK.card,
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  timeField: { flex: 1, alignItems: 'center' },
  timeFieldLabel: {
    fontSize: 11, fontWeight: '600', color: DARK.secondaryText,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4,
  },
  timeFieldValue: { fontSize: 18, fontWeight: '700', color: DARK.text },
  timeDivider: { alignItems: 'center', paddingHorizontal: 8 },
  timeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: DARK.green },
  timeLine: { width: 1.5, height: 16, backgroundColor: DARK.cardBorder },
  durationBadge: { fontSize: 10, fontWeight: '700', color: DARK.green, marginTop: 4 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: DARK.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  toggleLabel: { fontSize: 15, fontWeight: '500', color: DARK.text },
  ctaContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 30 : 20, paddingTop: 12,
    backgroundColor: DARK.bg,
  },
  ctaButton: {
    backgroundColor: DARK.green, borderRadius: 16, height: 56,
    justifyContent: 'center', alignItems: 'center',
  },
  ctaDisabled: { opacity: 0.6 },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  modalContainer: { flex: 1, backgroundColor: DARK.bg },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: DARK.cardBorder,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: DARK.text },
  modalClose: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: DARK.card,
    justifyContent: 'center', alignItems: 'center',
  },
  timeOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: DARK.card, borderRadius: 12, padding: 16, marginBottom: 6,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  timeOptionActive: { borderColor: DARK.green, backgroundColor: DARK.green + '15' },
  timeOptionText: { fontSize: 16, fontWeight: '600', color: DARK.text },
  timeOptionTextActive: { color: DARK.green },
  checkCircle: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: DARK.green,
    justifyContent: 'center', alignItems: 'center',
  },
});
