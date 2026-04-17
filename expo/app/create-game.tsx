import { useState, useRef, useEffect } from 'react';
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
  Switch,
  Keyboard,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  X, ChevronDown, MapPin, Minus, Plus,
  Clock, Calendar, Users,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString } from '@/lib/date-utils';
import { BlurView } from 'expo-blur';

import { useGames } from '@/providers/GamesProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { CricketFormat, BallType } from '@/types';
import { Colors, Typography, Spacing, Layout, Shadows } from '@/lib/design-system';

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
];

const SKILL_LEVELS: Array<'beginner' | 'intermediate' | 'advanced'> = [
  'beginner', 'intermediate', 'advanced',
];

const SKILL_COLORS: Record<string, string> = {
  beginner: '#34C759',
  intermediate: '#FF9F0A',
  advanced: '#FF453A',
};

const EQUIPMENT_OPTIONS: { name: string; emoji: string }[] = [
  { name: 'Bats', emoji: '🏏' },
  { name: 'Pads', emoji: '🦵' },
  { name: 'Gloves', emoji: '🧤' },
  { name: 'Helmet', emoji: '⛑️' },
  { name: 'Stumps', emoji: '🪵' },
  { name: 'Balls', emoji: '🟢' },
];

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES = ['00', '30'];
const MERIDIEMS = ['AM', 'PM'];
const WHEEL_ITEM_HEIGHT = 40;
const VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * VISIBLE_ITEMS;

const generateDateOptions = () => {
  const dates = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = toLocalDateString(d);
    const dayName = i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate().toString();
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    dates.push({ value: iso, dayName, dayNum, month });
  }
  return dates;
};

// Apple-style scroll wheel column
function WheelColumn({ items, selected, onSelect, width = 56 }: {
  items: string[];
  selected: string;
  onSelect: (value: string) => void;
  width?: number;
}) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<Animated.ScrollView>(null);
  const centerOffset = Math.floor(VISIBLE_ITEMS / 2);

  useEffect(() => {
    const idx = items.indexOf(selected);
    if (idx >= 0 && scrollRef.current) {
      setTimeout(() => {
        (scrollRef.current as any)?.scrollTo?.({ y: idx * WHEEL_ITEM_HEIGHT, animated: false });
        (scrollRef.current as any)?.getNode?.()?.scrollTo?.({ y: idx * WHEEL_ITEM_HEIGHT, animated: false });
      }, 50);
    }
  }, []);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    if (items[clamped] !== selected) {
      onSelect(items[clamped]);
    }
  };

  return (
    <View style={[styles.wheelColumn, { width }]}>
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate={0.9}
        bounces={false}
        nestedScrollEnabled
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        contentContainerStyle={{
          paddingVertical: centerOffset * WHEEL_ITEM_HEIGHT,
        }}
      >
        {items.map((item, index) => {
          const inputRange = [
            (index - 2) * WHEEL_ITEM_HEIGHT,
            (index - 1) * WHEEL_ITEM_HEIGHT,
            index * WHEEL_ITEM_HEIGHT,
            (index + 1) * WHEEL_ITEM_HEIGHT,
            (index + 2) * WHEEL_ITEM_HEIGHT,
          ];

          const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.15, 0.4, 1.0, 0.4, 0.15],
            extrapolate: 'clamp',
          });

          const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.8, 0.9, 1.05, 0.9, 0.8],
            extrapolate: 'clamp',
          });

          const rotateX = scrollY.interpolate({
            inputRange,
            outputRange: ['-55deg', '-25deg', '0deg', '25deg', '55deg'],
            extrapolate: 'clamp',
          });

          return (
            <TouchableOpacity
              key={item}
              activeOpacity={0.7}
              onPress={() => {
                (scrollRef.current as any)?.scrollTo?.({ y: index * WHEEL_ITEM_HEIGHT, animated: true });
                (scrollRef.current as any)?.getNode?.()?.scrollTo?.({ y: index * WHEEL_ITEM_HEIGHT, animated: true });
                onSelect(item);
              }}
            >
              <Animated.View
                style={[
                  styles.wheelItem,
                  {
                    opacity,
                    transform: [
                      { perspective: 500 },
                      { rotateX },
                      { scale },
                    ],
                  },
                ]}
              >
                <Text style={styles.wheelItemText}>{item}</Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </Animated.ScrollView>

      {/* Selection indicator — subtle line separators */}
      <View style={styles.wheelHighlight} pointerEvents="none" />
    </View>
  );
}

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

  const venueSuggestions = venueName.trim().length >= 2
    ? PNW_VENUES.filter((v) =>
        v.name.toLowerCase().includes(venueName.toLowerCase()) ||
        v.city.toLowerCase().includes(venueName.toLowerCase())
      ).slice(0, 5)
    : [];
  const [date, setDate] = useState(toLocalDateString(new Date()));
  const [startHour, setStartHour] = useState('09');
  const [startMinute, setStartMinute] = useState('00');
  const [startMeridiem, setStartMeridiem] = useState('AM');
  const startTime = `${startHour}:${startMinute} ${startMeridiem}`;
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [description, setDescription] = useState('');
  const [equipmentAvailable, setEquipmentAvailable] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

  const toggleEquipment = (name: string) => {
    setSelectedEquipment((prev) =>
      prev.includes(name) ? prev.filter((e) => e !== name) : [...prev, name]
    );
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const dateOptions = generateDateOptions();

  const handleFormatChange = (f: CricketFormat) => {
    setFormat(f);
    const fmt = CRICKET_FORMATS.find(c => c.name === f);
    if (fmt) {
      if (fmt.overs) setCustomOvers(fmt.overs);
      setPlayersPerSide(fmt.players);
      setOpenSlots(fmt.players * 2 - 1);
      setBallType(fmt.ballDefault);
    }
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!venueName.trim()) {
      showAlert('Venue Required', 'Please enter a venue name');
      return;
    }
    if (isCreating) return;
    setIsCreating(true);
    try {
      const totalPlayers = playersPerSide * 2;
      const payload = {
        venue_name: venueName.trim(),
        venue_address: venueAddress.trim() || undefined,
        sport: 'Cricket',
        format,
        custom_overs: customOvers,
        players_per_side: playersPerSide,
        ball_type: ballType,
        date,
        start_time: startTime,
        end_time: startTime,
        max_players: totalPlayers,
        spots_total: openSlots + 1,
        skill_level: skillLevel,
        description: description || null,
        equipment_provided: equipmentAvailable && selectedEquipment.length > 0 ? selectedEquipment : undefined,
        equipment_required: !equipmentAvailable,
      };
      console.log('[CreateGame] Submitting:', JSON.stringify(payload));
      const result = await createGame.mutateAsync(payload);
      console.log('[CreateGame] Success! Game ID:', result?.id);

      try {
        safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      } catch (_) { /* ignore haptics failures */ }

      setIsCreating(false);
      router.back();
    } catch (error: any) {
      console.warn('[CreateGame] Error:', error);
      setIsCreating(false);
      showAlert('Error', error?.message || 'Failed to create game. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header — iOS 26 inline style, no background circle buttons */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <Text style={styles.headerCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Host a Game</Text>
          <View style={{ width: 56 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {/* ── FORMAT ── */}
          <Text style={styles.sectionLabel}>FORMAT</Text>
          <View style={styles.glassCard}>
            <View style={styles.formatGrid}>
              {CRICKET_FORMATS.map((f) => {
                const isActive = format === f.name;
                return (
                  <TouchableOpacity
                    key={f.name}
                    style={[styles.formatOption, isActive && styles.formatOptionActive]}
                    onPress={() => handleFormatChange(f.name)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.formatEmoji}>{f.emoji}</Text>
                    <Text style={[styles.formatName, isActive && styles.formatNameActive]}>{f.name}</Text>
                    <Text style={[styles.formatSub, isActive && styles.formatSubActive]}>{f.subtitle}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── MATCH SETUP ── */}
          <Text style={styles.sectionLabel}>MATCH SETUP</Text>
          <View style={styles.glassCard}>
            {/* Overs */}
            {format !== 'Net Session' && (
              <>
                <View style={styles.inlineRow}>
                  <Text style={styles.rowLabel}>Overs</Text>
                  <View style={styles.stepperInline}>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setCustomOvers(Math.max(1, customOvers - 1))}>
                      <Minus color={Colors.tint} size={16} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{customOvers}</Text>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setCustomOvers(Math.min(50, customOvers + 1))}>
                      <Plus color={Colors.tint} size={16} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.inlineSeparator} />
              </>
            )}

            {/* Players Per Side */}
            <View style={styles.inlineRow}>
              <Text style={styles.rowLabel}>Players Per Side</Text>
              <View style={styles.stepperInline}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setPlayersPerSide(Math.max(2, playersPerSide - 1))}>
                  <Minus color={Colors.tint} size={16} />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{playersPerSide}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setPlayersPerSide(Math.min(15, playersPerSide + 1))}>
                  <Plus color={Colors.tint} size={16} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inlineSeparator} />

            {/* Open Slots */}
            <View style={styles.inlineRow}>
              <View>
                <Text style={styles.rowLabel}>Open Slots</Text>
                <Text style={styles.rowHint}>of {playersPerSide * 2} total</Text>
              </View>
              <View style={styles.stepperInline}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setOpenSlots(Math.max(1, openSlots - 1))}>
                  <Minus color={Colors.tint} size={16} />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{openSlots}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setOpenSlots(Math.min(playersPerSide * 2 - 1, openSlots + 1))}>
                  <Plus color={Colors.tint} size={16} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inlineSeparator} />

            {/* Ball Type */}
            <View style={styles.inlineRow}>
              <Text style={styles.rowLabel}>Ball Type</Text>
              <View style={styles.segmentRow}>
                {BALL_TYPE_OPTIONS.map((b) => (
                  <TouchableOpacity
                    key={b.name}
                    style={[styles.segmentBtn, ballType === b.name && styles.segmentBtnActive]}
                    onPress={() => { setBallType(b.name); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
                  >
                    <Text style={[styles.segmentText, ballType === b.name && styles.segmentTextActive]}>
                      {b.emoji} {b.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* ── VENUE ── */}
          <Text style={styles.sectionLabel}>VENUE</Text>
          <View style={[styles.glassCard, { zIndex: 10 }]}>
            <TextInput
              style={styles.glassInput}
              placeholder="Search or type a venue..."
              placeholderTextColor={Colors.tertiaryLabel}
              value={venueName}
              onChangeText={(text) => {
                setVenueName(text);
                setShowVenueSuggestions(true);
              }}
              onFocus={() => setShowVenueSuggestions(true)}
            />
            {showVenueSuggestions && venueSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {venueSuggestions.map((v, i) => (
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
                    <MapPin color={Colors.tint} size={15} />
                    <View style={styles.suggestionText}>
                      <Text style={styles.suggestionName}>{v.name}</Text>
                      <Text style={styles.suggestionAddress} numberOfLines={1}>{v.city} · {v.address}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View style={{ height: 8 }} />
            <TextInput
              style={styles.glassInput}
              placeholder="Address (optional)"
              placeholderTextColor={Colors.tertiaryLabel}
              value={venueAddress}
              onChangeText={setVenueAddress}
            />
          </View>

          {/* ── DATE ── */}
          <Text style={styles.sectionLabel}>DATE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {dateOptions.map((d) => {
              const isActive = date === d.value;
              return (
                <TouchableOpacity
                  key={d.value}
                  style={[styles.dateCard, isActive && styles.dateCardActive]}
                  onPress={() => { setDate(d.value); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
                >
                  <Text style={[styles.dateDayName, isActive && styles.dateTextActive]}>{d.dayName}</Text>
                  <Text style={[styles.dateDayNum, isActive && styles.dateTextActive]}>{d.dayNum}</Text>
                  <Text style={[styles.dateMonth, isActive && styles.dateTextActive]}>{d.month}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── TIME ── */}
          <Text style={styles.sectionLabel}>START TIME</Text>
          <View style={styles.glassCard}>
            <View style={styles.wheelContainer}>
              <WheelColumn
                items={HOURS}
                selected={startHour}
                onSelect={(v) => { setStartHour(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              />
              <Text style={styles.wheelColon}>:</Text>
              <WheelColumn
                items={MINUTES}
                selected={startMinute}
                onSelect={(v) => { setStartMinute(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              />
              <WheelColumn
                items={MERIDIEMS}
                selected={startMeridiem}
                onSelect={(v) => { setStartMeridiem(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              />
            </View>
          </View>

          {/* ── SKILL LEVEL ── */}
          <Text style={styles.sectionLabel}>SKILL LEVEL</Text>
          <View style={styles.glassCard}>
            <View style={styles.segmentRow}>
              {SKILL_LEVELS.map((level) => {
                const isActive = skillLevel === level;
                const color = SKILL_COLORS[level];
                return (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.segmentBtn,
                      isActive && { backgroundColor: color + '20', borderColor: color },
                    ]}
                    onPress={() => { setSkillLevel(level); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
                  >
                    <Text style={[styles.segmentText, isActive && { color }]}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── EQUIPMENT ── */}
          <Text style={styles.sectionLabel}>EQUIPMENT</Text>
          <View style={styles.glassCard}>
            <View style={styles.inlineRow}>
              <Text style={styles.rowLabel}>Equipment to share</Text>
              <Switch
                value={equipmentAvailable}
                onValueChange={(val) => {
                  setEquipmentAvailable(val);
                  if (!val) setSelectedEquipment([]);
                }}
                trackColor={{ false: Colors.tertiaryLabel, true: Colors.tint + '60' }}
                thumbColor={equipmentAvailable ? Colors.tint : '#FFFFFF'}
                ios_backgroundColor={Colors.tertiaryLabel}
              />
            </View>
            {equipmentAvailable && (
              <>
                <View style={styles.inlineSeparator} />
                <View style={styles.equipmentGrid}>
                  {EQUIPMENT_OPTIONS.map((eq) => {
                    const isSelected = selectedEquipment.includes(eq.name);
                    return (
                      <TouchableOpacity
                        key={eq.name}
                        style={[styles.equipmentChip, isSelected && styles.equipmentChipActive]}
                        onPress={() => toggleEquipment(eq.name)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.equipmentEmoji}>{eq.emoji}</Text>
                        <Text style={[styles.equipmentText, isSelected && styles.equipmentTextActive]}>{eq.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}
          </View>

          {/* ── NOTES ── */}
          <Text style={styles.sectionLabel}>
            NOTES <Text style={styles.optionalTag}>optional</Text>
          </Text>
          <View style={styles.glassCard}>
            <TextInput
              style={[styles.glassInput, { minHeight: 72, textAlignVertical: 'top' }]}
              placeholder="Anything players should know..."
              placeholderTextColor={Colors.tertiaryLabel}
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Sticky CTA — frosted glass bar */}
        <BlurView intensity={40} tint="dark" style={styles.ctaContainer}>
          <TouchableOpacity
            style={[styles.ctaButton, (isCreating || createGame.isPending) && styles.ctaDisabled]}
            onPress={handleCreate}
            disabled={isCreating || createGame.isPending}
          >
            {(isCreating || createGame.isPending) ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.ctaText}>Create Game</Text>
            )}
          </TouchableOpacity>
        </BlurView>
      </KeyboardAvoidingView>

      <AlertComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },

  // Header — iOS 26 inline text buttons, centered title
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 14,
  },
  headerCancel: {
    ...Typography.body,
    color: Colors.tint,
  },
  headerTitle: {
    ...Typography.headline,
    color: Colors.label,
  },

  form: {
    paddingHorizontal: Layout.screenPadding,
  },

  // Section labels — uppercase footnote
  sectionLabel: {
    ...Typography.footnote,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    textTransform: 'uppercase',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  optionalTag: {
    ...Typography.caption2,
    fontWeight: '400',
    color: Colors.tertiaryLabel,
    textTransform: 'lowercase',
  },

  // Glass card — the iOS 26 frosted container
  glassCard: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    padding: Layout.screenPadding,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },

  // Format grid — 2-col inside glass
  formatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  formatOption: {
    width: '48%' as any,
    backgroundColor: Colors.bg,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  formatOptionActive: {
    backgroundColor: Colors.tintMuted,
  },
  formatEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  formatName: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.label,
  },
  formatNameActive: {
    color: Colors.tint,
  },
  formatSub: {
    ...Typography.caption1,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },
  formatSubActive: {
    color: Colors.tint,
  },

  // Inline row inside glass card (like iOS Settings rows)
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  inlineSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginVertical: 6,
  },
  rowLabel: {
    ...Typography.body,
    color: Colors.label,
  },
  rowHint: {
    ...Typography.caption1,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },

  // Stepper — compact inline
  stepperInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.glassBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepValue: {
    ...Typography.title3,
    fontWeight: '700',
    color: Colors.label,
    minWidth: 28,
    textAlign: 'center',
  },

  // Segmented buttons
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  segmentBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.bg,
  },
  segmentBtnActive: {
    backgroundColor: Colors.tintMuted,
  },
  segmentText: {
    ...Typography.footnote,
    fontWeight: '600',
    color: Colors.secondaryLabel,
  },
  segmentTextActive: {
    color: Colors.tint,
  },

  // Glass input
  glassInput: {
    backgroundColor: Colors.bg,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...Typography.body,
    color: Colors.label,
    letterSpacing: 0,
  },

  // Suggestions
  suggestionsContainer: {
    backgroundColor: Colors.elevatedBg,
    borderRadius: 8,
    marginTop: 6,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.separator,
  },
  suggestionText: { marginLeft: 10, flex: 1 },
  suggestionName: {
    ...Typography.subheadline,
    fontWeight: '600',
    color: Colors.label,
  },
  suggestionAddress: {
    ...Typography.caption1,
    color: Colors.secondaryLabel,
    marginTop: 2,
  },

  // Date picker — horizontal pills
  dateRow: {
    gap: 8,
    paddingBottom: 4,
  },
  dateCard: {
    alignItems: 'center',
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    paddingVertical: 10,
    width: 60,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    ...Shadows.card,
  },
  dateCardActive: {
    backgroundColor: Colors.tintMuted,
  },
  dateDayName: {
    ...Typography.caption2,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    marginBottom: 2,
  },
  dateDayNum: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.label,
  },
  dateMonth: {
    ...Typography.caption2,
    fontWeight: '500',
    color: Colors.secondaryLabel,
    marginTop: 1,
  },
  dateTextActive: {
    color: Colors.tint,
  },

  // Wheel picker
  wheelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: WHEEL_HEIGHT,
    overflow: 'hidden',
  },
  wheelColumn: {
    height: WHEEL_HEIGHT,
    position: 'relative',
    overflow: 'hidden',
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wheelItemText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.label,
    letterSpacing: 1,
  },
  wheelHighlight: {
    position: 'absolute',
    top: Math.floor(VISIBLE_ITEMS / 2) * WHEEL_ITEM_HEIGHT,
    left: 4,
    right: 4,
    height: WHEEL_ITEM_HEIGHT,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.separator,
    backgroundColor: 'transparent',
  },
  wheelColon: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.secondaryLabel,
    marginHorizontal: 2,
  },

  // Equipment grid
  equipmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 8,
  },
  equipmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.bg,
  },
  equipmentChipActive: {
    backgroundColor: Colors.tintMuted,
  },
  equipmentEmoji: { fontSize: 16 },
  equipmentText: {
    ...Typography.footnote,
    fontWeight: '600',
    color: Colors.secondaryLabel,
  },
  equipmentTextActive: { color: Colors.tint },

  // CTA
  ctaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    paddingTop: 12,
    overflow: 'hidden',
  },
  ctaButton: {
    backgroundColor: Colors.tint,
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaDisabled: { opacity: 0.5 },
  ctaText: {
    ...Typography.headline,
    color: '#000',
  },
});
