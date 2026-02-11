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
import { X, ChevronDown, MapPin, Minus, Plus } from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';

import Colors from '@/constants/colors';
import { useGames } from '@/providers/GamesProvider';
import { supabase } from '@/lib/supabase-client';

const SPORTS = ['Pickleball', 'Tennis', 'Badminton', 'Basketball', 'Football'];
const SKILL_LEVELS: Array<'beginner' | 'intermediate' | 'advanced'> = ['beginner', 'intermediate', 'advanced'];

export default function CreateGameScreen() {
  const { createGame } = useGames();
  const [venueId, setVenueId] = useState('');
  const [venueName, setVenueName] = useState('');
  const [sport, setSport] = useState('Pickleball');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('06:00 PM');
  const [endTime, setEndTime] = useState('07:00 PM');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [pricePerPlayer, setPricePerPlayer] = useState('');
  const [description, setDescription] = useState('');
  const [showVenuePicker, setShowVenuePicker] = useState(false);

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

  const generateDateOptions = () => {
    const dates = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      dates.push({ value: iso, label });
    }
    return dates;
  };

  const dateOptions = generateDateOptions();

  const timeOptions = [
    '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM',
    '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
    '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM', '10:00 PM',
  ];

  const handleCreate = async () => {
    if (!venueId) {
      Alert.alert('Select Venue', 'Please choose a venue for your game');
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

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Game Created!', 'Players can now find and join your game.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create game');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <X color={Colors.light.text} size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Game</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>
          {/* Venue Selector */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Venue</Text>
            <TouchableOpacity style={styles.selector} onPress={() => setShowVenuePicker(true)}>
              <MapPin color={venueId ? Colors.light.primary : Colors.light.secondaryText} size={18} />
              <Text style={[styles.selectorText, !venueId && styles.placeholderText]} numberOfLines={1}>
                {venueName || 'Select a venue'}
              </Text>
              <ChevronDown color={Colors.light.secondaryText} size={18} />
            </TouchableOpacity>
          </View>

          {/* Sport */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Sport</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {SPORTS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.chip, sport === s && styles.chipActive]}
                  onPress={() => setSport(s)}
                >
                  <Text style={[styles.chipText, sport === s && styles.chipTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Date */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Date</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {dateOptions.map((d) => (
                <TouchableOpacity
                  key={d.value}
                  style={[styles.chip, date === d.value && styles.chipActive]}
                  onPress={() => setDate(d.value)}
                >
                  <Text style={[styles.chipText, date === d.value && styles.chipTextActive]}>{d.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Time */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Start Time</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {timeOptions.map((t) => (
                <TouchableOpacity
                  key={`start-${t}`}
                  style={[styles.chip, styles.chipSmall, startTime === t && styles.chipActive]}
                  onPress={() => setStartTime(t)}
                >
                  <Text style={[styles.chipText, styles.chipTextSmall, startTime === t && styles.chipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>End Time</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {timeOptions.map((t) => (
                <TouchableOpacity
                  key={`end-${t}`}
                  style={[styles.chip, styles.chipSmall, endTime === t && styles.chipActive]}
                  onPress={() => setEndTime(t)}
                >
                  <Text style={[styles.chipText, styles.chipTextSmall, endTime === t && styles.chipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Max Players */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Max Players</Text>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setMaxPlayers(Math.max(2, maxPlayers - 1))}
              >
                <Minus color={Colors.light.text} size={18} />
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{maxPlayers}</Text>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setMaxPlayers(Math.min(20, maxPlayers + 1))}
              >
                <Plus color={Colors.light.text} size={18} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Skill Level */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Skill Level</Text>
            <View style={styles.chipsRow}>
              {SKILL_LEVELS.map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[styles.chip, skillLevel === level && styles.chipActive]}
                  onPress={() => setSkillLevel(level)}
                >
                  <Text style={[styles.chipText, skillLevel === level && styles.chipTextActive]}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Price per player */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Price per Player (optional)</Text>
            <View style={styles.inputRow}>
              <Text style={styles.currencyPrefix}>$</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="0.00"
                placeholderTextColor={Colors.light.secondaryText}
                keyboardType="decimal-pad"
                value={pricePerPlayer}
                onChangeText={setPricePerPlayer}
              />
            </View>
          </View>

          {/* Description */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Any details about the game..."
              placeholderTextColor={Colors.light.secondaryText}
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.createButton, createGame.isPending && styles.createButtonDisabled]}
            onPress={handleCreate}
            disabled={createGame.isPending}
          >
            {createGame.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.createButtonText}>Create Game</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Venue Picker Modal */}
      <Modal visible={showVenuePicker} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Venue</Text>
            <TouchableOpacity onPress={() => setShowVenuePicker(false)}>
              <X color={Colors.light.text} size={24} />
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
                  setShowVenuePicker(false);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View>
                  <Text style={styles.venueItemName}>{item.name}</Text>
                  <Text style={styles.venueItemLocation}>{item.location}</Text>
                </View>
                <Text style={styles.venueItemSport}>{item.sport}</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No venues available</Text>
            }
          />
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
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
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
    padding: 20,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 10,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    color: Colors.light.text,
    fontWeight: '500',
  },
  placeholderText: {
    color: Colors.light.secondaryText,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  chipSmall: {
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  chipTextSmall: {
    fontSize: 13,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.text,
    minWidth: 30,
    textAlign: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    height: 52,
    paddingHorizontal: 14,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.secondaryText,
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.light.text,
  },
  textArea: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 14,
    fontSize: 15,
    fontWeight: '500',
    color: Colors.light.text,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  createButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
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
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  venueItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
  venueItemSport: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.light.secondaryText,
    fontSize: 15,
    paddingVertical: 40,
  },
});
