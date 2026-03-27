import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';
import { getSportEmoji } from '@/utils/gamification';

interface Props {
  sports: string[];
  selected: string;
  onSelect: (sport: string) => void;
  showEmoji?: boolean;
}

export default function SportFilterChips({ sports, selected, onSelect, showEmoji = false }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {sports.map((sport) => {
        const isActive = selected === sport;
        const isAll = sport === 'All' || sport === 'All Levels';
        return (
          <TouchableOpacity
            key={sport}
            style={[styles.chip, isActive && styles.chipActive]}
            onPress={() => onSelect(sport)}
          >
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {showEmoji && !isAll ? `${getSportEmoji(sport)} ` : ''}
              {sport}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  chipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
