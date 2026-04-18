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
  Clock, Calendar, Users, RotateCcw,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';
import { toLocalDateString, parseGameDateTime } from '@/lib/date-utils';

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
// Full minute range so the past-time guard can land on a still-valid
// slot even within the current hour (e.g. at 4:06 PM, 4:05 is past but
// 4:10 is still future). Was ['00','30'] before.
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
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
function WheelColumn({ items, selected, onSelect, width = 56, isDisabled }: {
  items: string[];
  selected: string;
  onSelect: (value: string) => void;
  width?: number;
  // Optional predicate to grey out individual items. Disabled items are
  // still rendered (so the wheel layout stays stable) but dimmed, non-
  // tappable, and if the user scrolls to land on one we snap forward to
  // the next enabled item. Used to block past start times when the host
  // has picked today's date.
  isDisabled?: (item: string) => boolean;
}) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);
  const centerOffset = Math.floor(VISIBLE_ITEMS / 2); // padding items above/below

  // Ref-based guard to suppress handleScrollEnd during programmatic
  // scrolls. Without this, every scrollTo() we issue fires the end
  // handler, which in turn may call onSelect again — a ping-pong loop
  // that previously manifested as wheels 'scrolling infinitely by
  // themselves'. Numeric counter (not boolean) because two scroll
  // events (momentum + drag-end) can fire per programmatic scroll.
  const programmaticScrollCount = useRef(0);
  const scrollProgrammatically = (targetIdx: number, animated: boolean) => {
    programmaticScrollCount.current += 2; // expect up to 2 end events
    (scrollRef.current as any)?.scrollTo?.({ y: targetIdx * WHEEL_ITEM_HEIGHT, animated });
    (scrollRef.current as any)?.getNode?.()?.scrollTo?.({ y: targetIdx * WHEEL_ITEM_HEIGHT, animated });
  };

  // Re-scroll whenever `selected` changes — e.g. when the parent's
  // past-time guard auto-advances the selection, the wheel should
  // visually catch up instead of lying about the current choice.
  useEffect(() => {
    const idx = items.indexOf(selected);
    if (idx >= 0 && scrollRef.current) {
      setTimeout(() => scrollProgrammatically(idx, false), 50);
    }
  }, [selected, items]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Ignore programmatic scrolls so we don't ping-pong with the
    // effect above or with our own snap-forward below.
    if (programmaticScrollCount.current > 0) {
      programmaticScrollCount.current -= 1;
      return;
    }

    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(index, items.length - 1));

    // If the user landed on a disabled item, hop forward to the next
    // enabled one. Falls back to the last enabled one if we're past the
    // end.
    let finalIdx = clamped;
    if (isDisabled && isDisabled(items[finalIdx])) {
      const forward = items.findIndex((it, i) => i >= clamped && !isDisabled(it));
      if (forward >= 0) finalIdx = forward;
      else {
        for (let i = items.length - 1; i >= 0; i--) {
          if (!isDisabled(items[i])) { finalIdx = i; break; }
        }
      }
      // Only issue a visual snap if we're actually moving — otherwise
      // we burn a programmatic-scroll counter for nothing.
      if (finalIdx !== clamped) {
        setTimeout(() => scrollProgrammatically(finalIdx, true), 0);
      }
    }

    if (items[finalIdx] !== selected) {
      onSelect(items[finalIdx]);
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

          const disabled = !!(isDisabled && isDisabled(item));

          return (
            <TouchableOpacity
              key={item}
              activeOpacity={disabled ? 1 : 0.7}
              disabled={disabled}
              onPress={() => {
                if (disabled) return;
                scrollProgrammatically(index, true);
                onSelect(item);
              }}
            >
              <Animated.View
                style={[
                  styles.wheelItem,
                  {
                    // Disabled items dim further on top of the
                    // distance-based opacity so they read as
                    // unavailable at any scroll position.
                    opacity: disabled ? Animated.multiply(opacity, 0.35) : opacity,
                    transform: [
                      { perspective: 500 },
                      { rotateX },
                      { scale },
                    ],
                  },
                ]}
              >
                <Text style={[styles.wheelItemText, disabled && styles.wheelItemTextDisabled]}>{item}</Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </Animated.ScrollView>

      {/* Selection indicator — subtle line separators like Apple */}
      <View style={styles.wheelHighlight} pointerEvents="none" />
    </View>
  );
}

export default function CreateGameScreen() {
  const { createGame, myCreatedGames } = useGames();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [format, setFormat] = useState<CricketFormat>('T20');
  const [customOvers, setCustomOvers] = useState(20);
  const [playersPerSide, setPlayersPerSide] = useState(11);
  const [openSlots, setOpenSlots] = useState(20);
  const [ballType, setBallType] = useState<BallType>('Tennis');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false);

  // Most recent hosted match — used as the "Repeat last match" quick-fill.
  // We sort by created_at desc and exclude cancelled ones so the shortcut
  // surfaces the host's last *real* match. Hidden once they've modified the
  // form away from defaults (see `hasPrefillDismissed`).
  const lastHostedGame = (() => {
    if (!myCreatedGames || myCreatedGames.length === 0) return null;
    const active = myCreatedGames.filter((g) => g.status !== 'cancelled');
    if (active.length === 0) return null;
    return [...active].sort((a, b) => {
      const aT = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bT = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bT - aT;
    })[0];
  })();

  const [hasPrefillDismissed, setHasPrefillDismissed] = useState(false);

  // Filter venues based on typed text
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

  // ======= Past-time guard for the time wheels =======
  // When the host picks today, any start time that's already in the past
  // should be visibly unavailable in the wheel — not just blocked at
  // submit. We compute three predicates (one per wheel) against a single
  // `now` timestamp that refreshes when `date` changes or the relevant
  // sibling selections change, so disabled slots stay accurate.
  //
  // A 2-minute grace window matches handleCreate: don't immediately grey
  // out 4:00 PM the instant the clock ticks to 4:00:01.
  const todayStr = toLocalDateString(new Date());
  const isToday = date === todayStr;
  const nowMs = Date.now();
  const GRACE_MS = 2 * 60 * 1000;

  const combineToMs = (h: string, m: string, mer: string): number => {
    return parseGameDateTime(date, `${h}:${m} ${mer}`).getTime();
  };

  // A slot is 'past' if its start time + grace is already before now.
  const isPast = (ms: number) => !isNaN(ms) && ms + GRACE_MS < nowMs;

  // Hour disabled: no (minute, meridiem) combo with this hour is still future.
  const isHourDisabled = (h: string): boolean => {
    if (!isToday) return false;
    // Check every minute × meridiem combination for this hour. If at least
    // one is still in the future, the hour stays enabled. Meridiem is
    // narrowed to the currently selected one to respect AM/PM context —
    // otherwise 09 AM would look valid at 4pm because 09 PM is still future.
    return MINUTES.every((m) => isPast(combineToMs(h, m, startMeridiem)));
  };

  // Minute disabled: (selected hour, this minute, selected meridiem) is past.
  const isMinuteDisabled = (m: string): boolean => {
    if (!isToday) return false;
    return isPast(combineToMs(startHour, m, startMeridiem));
  };

  // Meridiem disabled: every hour×minute combo in this half-day is past.
  const isMeridiemDisabled = (mer: string): boolean => {
    if (!isToday) return false;
    return HOURS.every((h) => MINUTES.every((m) => isPast(combineToMs(h, m, mer))));
  };

  // Auto-advance: if the currently-selected time is now in the past (e.g.
  // the user just switched the date to today, or the clock rolled past
  // their selection), jump to the earliest valid slot so the wheel never
  // displays a disabled value in its highlight row.
  useEffect(() => {
    if (!isToday) return;
    const selectedMs = combineToMs(startHour, startMinute, startMeridiem);
    if (!isPast(selectedMs)) return;

    // Find the first valid (mer, hour, minute) combo in chronological order.
    for (const mer of MERIDIEMS) {
      for (const h of HOURS) {
        // Wheel order is 01..12, but chronological order within a half-day
        // starts at 12 then 01..11. Translate wheel hour to clock hour.
        // We simply try all 12 — first future one wins.
        for (const m of MINUTES) {
          if (!isPast(combineToMs(h, m, mer))) {
            if (mer !== startMeridiem) setStartMeridiem(mer);
            if (h !== startHour) setStartHour(h);
            if (m !== startMinute) setStartMinute(m);
            return;
          }
        }
      }
    }
    // If nothing valid today (after ~11:30 PM), leave selection alone —
    // handleCreate will still block at submit. In practice users would
    // just pick tomorrow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [description, setDescription] = useState('');
  const [equipmentAvailable, setEquipmentAvailable] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  // Join mode: when true, tapping "Join" adds the player immediately; when
  // false (default), the host reviews each request. Default to approval
  // required because that's the safer, more common host expectation.
  const [autoApprove, setAutoApprove] = useState(false);

  const toggleEquipment = (name: string) => {
    setSelectedEquipment((prev) =>
      prev.includes(name) ? prev.filter((e) => e !== name) : [...prev, name]
    );
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
  };

  const dateOptions = generateDateOptions();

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

  const [isCreating, setIsCreating] = useState(false);

  // One-tap repeat: copy everything sport-related from the last hosted match
  // but reset the date to today and clear description, since those are the
  // fields hosts almost always change when rescheduling.
  const handleRepeatLastMatch = () => {
    if (!lastHostedGame) return;
    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Medium);
    const g = lastHostedGame;
    if (g.format) setFormat(g.format);
    if (g.custom_overs) setCustomOvers(g.custom_overs);
    if (g.players_per_side) {
      setPlayersPerSide(g.players_per_side);
      setOpenSlots(Math.max(0, g.players_per_side * 2 - 1));
    }
    if (g.ball_type) setBallType(g.ball_type);
    if (g.venue_name) setVenueName(g.venue_name);
    if (g.venue_address) setVenueAddress(g.venue_address);
    // 'all' is only valid for browsing filters, not for hosting — coerce to intermediate
    setSkillLevel(g.skill_level === 'all' ? 'intermediate' : g.skill_level);
    // Keep the time of day the host typically plays at; default date = today.
    setDate(toLocalDateString(new Date()));
    if (g.start_time) {
      const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(g.start_time.trim());
      if (m) {
        setStartHour(m[1].padStart(2, '0'));
        setStartMinute(m[2]);
        setStartMeridiem(m[3].toUpperCase());
      }
    }
    if (g.equipment_provided && g.equipment_provided.length > 0) {
      setEquipmentAvailable(true);
      setSelectedEquipment(g.equipment_provided);
    }
    if (typeof g.auto_approve === 'boolean') setAutoApprove(g.auto_approve);
    setHasPrefillDismissed(true);
  };

  const handleCreate = async () => {
    if (!venueName.trim()) {
      showAlert('Venue Required', 'Please enter a venue name');
      return;
    }

    // Block creating a match whose start time is already in the past.
    // The date picker already forbids past dates, but nothing stopped a
    // host from picking today + a time earlier than now. Use a small (2 min)
    // grace window so a host who taps Create right at the top of the hour
    // isn't rejected for being a few seconds late.
    const startsAt = parseGameDateTime(date, startTime);
    const GRACE_MS = 2 * 60 * 1000;
    if (!isNaN(startsAt.getTime()) && startsAt.getTime() + GRACE_MS < Date.now()) {
      showAlert(
        'Pick a future time',
        'This match would start in the past. Please choose a later start time.'
      );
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
        // end_time intentionally omitted — we don't ask the host for an
        // end time and the real duration depends on overs + innings. The
        // activity/home time filters use start_time + a 3h buffer when
        // end_time is absent, which is accurate enough for T20-length
        // matches. Previously we set end_time = start_time as a placeholder,
        // which made matches look 'over' the instant the start minute passed.
        max_players: totalPlayers,
        spots_total: openSlots + 1, // +1 for host
        skill_level: skillLevel,
        description: description || null,
        equipment_provided: equipmentAvailable && selectedEquipment.length > 0 ? selectedEquipment : undefined,
        equipment_required: !equipmentAvailable,
        auto_approve: autoApprove,
      };
      console.log('[CreateGame] Submitting:', JSON.stringify(payload));
      const result = await createGame.mutateAsync(payload);
      console.log('[CreateGame] Success! Game ID:', result?.id);

      try {
        safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      } catch (_) { /* ignore haptics failures */ }

      // Dismiss the create-game modal first, then present the confirmation
      // screen. Using dismiss + push (instead of just replace) keeps the tab
      // navigator underneath intact so Home is what's behind the new modal.
      setIsCreating(false);
      router.back();
      // Give the modal dismiss animation a beat before we push the next
      // modal — otherwise expo-router queues both transitions and iOS can
      // drop the second one.
      setTimeout(() => {
        router.push(`/game-created/${result?.id}` as any);
      }, 120);
    } catch (error: any) {
      console.warn('[CreateGame] Error:', error);
      setIsCreating(false);
      showAlert('Error', error?.message || 'Failed to create game. Please try again.');
    }
  };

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
          {/* Repeat last match — one-tap prefill of the form from the most
              recent hosted match. Hidden once used, so the banner doesn't
              linger while the host edits the form. */}
          {lastHostedGame && !hasPrefillDismissed && (
            <TouchableOpacity
              style={styles.repeatCard}
              onPress={handleRepeatLastMatch}
              activeOpacity={0.7}
            >
              <View style={styles.repeatIconWrap}>
                <RotateCcw color={DARK.green} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.repeatTitle}>Repeat last match</Text>
                <Text style={styles.repeatSubtitle} numberOfLines={1}>
                  {lastHostedGame.format || 'Cricket'} · {lastHostedGame.venue_name || 'Same venue'}
                </Text>
              </View>
              <Text style={styles.repeatAction}>Use</Text>
            </TouchableOpacity>
          )}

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

          {/* Overs & Players — side by side */}
          <View style={styles.stepperPairRow}>
            {format !== 'Net Session' && (
              <View style={styles.stepperPairItem}>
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
              </View>
            )}
            <View style={[styles.stepperPairItem, format === 'Net Session' && { flex: 1 }]}>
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
            </View>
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

          {/* Time — scroll wheel picker */}
          <Text style={styles.sectionLabel}>Start Time</Text>
          <View style={styles.wheelContainer}>
            <WheelColumn
              items={HOURS}
              selected={startHour}
              onSelect={(v) => { setStartHour(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              isDisabled={isHourDisabled}
            />
            <Text style={styles.wheelColon}>:</Text>
            <WheelColumn
              items={MINUTES}
              selected={startMinute}
              onSelect={(v) => { setStartMinute(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              isDisabled={isMinuteDisabled}
            />
            <WheelColumn
              items={MERIDIEMS}
              selected={startMeridiem}
              onSelect={(v) => { setStartMeridiem(v); safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light); }}
              isDisabled={isMeridiemDisabled}
            />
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

          {/* Join Mode — lets the host pick between open join (players
              land straight in the squad) or approval required (host
              reviews each request). Default is approval required. */}
          <Text style={styles.sectionLabel}>Join Mode</Text>
          <View style={styles.joinModeGrid}>
            <TouchableOpacity
              style={[styles.joinModeCard, !autoApprove && styles.joinModeCardActive]}
              onPress={() => {
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                setAutoApprove(false);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.joinModeTitle, !autoApprove && styles.joinModeTitleActive]}>
                Approval required
              </Text>
              <Text style={styles.joinModeSubtitle}>
                You review every join request
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.joinModeCard, autoApprove && styles.joinModeCardActive]}
              onPress={() => {
                safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                setAutoApprove(true);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.joinModeTitle, autoApprove && styles.joinModeTitleActive]}>
                Open join
              </Text>
              <Text style={styles.joinModeSubtitle}>
                Anyone can join instantly
              </Text>
            </TouchableOpacity>
          </View>

          {/* Equipment Toggle + Selection */}
          <Text style={styles.sectionLabel}>Equipment</Text>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Equipment available to share</Text>
            <Switch
              value={equipmentAvailable}
              onValueChange={(val) => {
                setEquipmentAvailable(val);
                if (!val) setSelectedEquipment([]);
              }}
              trackColor={{ false: '#48484A', true: DARK.green + '60' }}
              thumbColor={equipmentAvailable ? DARK.green : '#FFFFFF'}
              ios_backgroundColor="#48484A"
            />
          </View>
          {equipmentAvailable && (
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
          )}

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
            style={[styles.ctaButton, (isCreating || createGame.isPending) && styles.ctaDisabled]}
            onPress={handleCreate}
            disabled={isCreating || createGame.isPending}
          >
            {(isCreating || createGame.isPending) ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.ctaText}>Create Game</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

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
  repeatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.green + '40',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
  },
  joinModeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  joinModeCard: {
    flex: 1,
    backgroundColor: DARK.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: DARK.cardBorder,
  },
  joinModeCardActive: {
    borderColor: DARK.green,
    backgroundColor: DARK.green + '12',
  },
  joinModeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.text,
    marginBottom: 4,
  },
  joinModeTitleActive: {
    color: DARK.green,
  },
  joinModeSubtitle: {
    fontSize: 12,
    color: DARK.secondaryText,
    lineHeight: 16,
  },
  repeatIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: DARK.green + '18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  repeatTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DARK.text,
  },
  repeatSubtitle: {
    fontSize: 13,
    color: DARK.secondaryText,
    marginTop: 2,
  },
  repeatAction: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK.green,
    paddingHorizontal: 6,
  },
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
  stepperPairRow: {
    flexDirection: 'row', gap: 12, marginTop: 0,
  },
  stepperPairItem: {
    flex: 1,
  },
  stepperRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    backgroundColor: DARK.card, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: DARK.cardBorder,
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
    letterSpacing: 0,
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
    paddingVertical: 10, width: 62,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  dateCardActive: { borderColor: DARK.green, backgroundColor: DARK.green + '15' },
  dateDayName: { fontSize: 11, fontWeight: '600', color: DARK.secondaryText, marginBottom: 2 },
  dateDayNum: { fontSize: 20, fontWeight: '700', color: DARK.text },
  dateMonth: { fontSize: 11, fontWeight: '500', color: DARK.secondaryText, marginTop: 1 },
  dateTextActive: { color: DARK.green },
  wheelContainer: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: DARK.card, borderRadius: 16, borderWidth: 1, borderColor: DARK.cardBorder,
    paddingHorizontal: 10, height: WHEEL_HEIGHT,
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
    fontSize: 20, fontWeight: '600', color: DARK.text,
    letterSpacing: 1,
  },
  wheelItemTextDisabled: {
    color: DARK.secondaryText,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  wheelHighlight: {
    position: 'absolute',
    top: Math.floor(VISIBLE_ITEMS / 2) * WHEEL_ITEM_HEIGHT,
    left: 4, right: 4,
    height: WHEEL_ITEM_HEIGHT,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#48484A',
    backgroundColor: 'transparent',
  },
  wheelColon: {
    fontSize: 22, fontWeight: '600', color: DARK.secondaryText, marginHorizontal: 2,
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: DARK.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: DARK.cardBorder,
  },
  toggleLabel: { fontSize: 15, fontWeight: '500', color: DARK.text },
  equipmentGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10,
  },
  equipmentChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: DARK.card, borderWidth: 1.5, borderColor: DARK.cardBorder,
  },
  equipmentChipActive: {
    backgroundColor: DARK.green + '18', borderColor: DARK.green,
  },
  equipmentEmoji: { fontSize: 16 },
  equipmentText: { fontSize: 13, fontWeight: '600', color: DARK.secondaryText },
  equipmentTextActive: { color: DARK.green },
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

});
