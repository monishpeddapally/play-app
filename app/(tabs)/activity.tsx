import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Clock, Users, TrendingUp } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useActivities } from '@/providers/ActivitiesProvider';

export default function ActivityScreen() {
  const [filter, setFilter] = useState<'all' | 'today' | 'tomorrow'>('all');
  const { activities, joinActivity, leaveActivity, isActivityJoined } = useActivities();

  const filteredActivities = activities.filter((activity) => {
    if (filter === 'all') return true;
    if (filter === 'today') return activity.date === 'Today';
    if (filter === 'tomorrow') return activity.date === 'Tomorrow';
    return true;
  });

  const handleJoinActivity = async (activityId: string) => {
    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    const isJoined = isActivityJoined(activityId);

    if (isJoined) {
      Alert.alert(
        'Leave Activity?',
        `Are you sure you want to leave this ${activity.sport} game?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: async () => {
              try {
                await leaveActivity(activityId);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert('Left Activity', 'You have left the activity');
              } catch {
                Alert.alert('Error', 'Failed to leave activity');
              }
            },
          },
        ]
      );
      return;
    }

    if (activity.currentPlayers >= activity.playersNeeded) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Activity Full', 'This activity is already full');
      return;
    }

    try {
      await joinActivity(activityId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Joined! 🎉',
        `You've joined the ${activity.sport} game at ${activity.venue}`,
        [{ text: 'OK' }]
      );
    } catch {
      Alert.alert('Error', 'Failed to join activity. Please try again.');
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'Beginner':
        return '#34C759';
      case 'Intermediate':
        return '#FF9500';
      case 'Advanced':
        return '#FF3B30';
      default:
        return Colors.light.secondaryText;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Players</Text>
        <Text style={styles.subtitle}>Join games or create your own</Text>
      </View>

      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => setFilter('all')}
        >
          <Text
            style={[styles.filterText, filter === 'all' && styles.filterTextActive]}
          >
            All Games
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'today' && styles.filterChipActive]}
          onPress={() => setFilter('today')}
        >
          <Text
            style={[styles.filterText, filter === 'today' && styles.filterTextActive]}
          >
            Today
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'tomorrow' && styles.filterChipActive]}
          onPress={() => setFilter('tomorrow')}
        >
          <Text
            style={[
              styles.filterText,
              filter === 'tomorrow' && styles.filterTextActive,
            ]}
          >
            Tomorrow
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filteredActivities.map((activity) => (
          <View key={activity.id} style={styles.activityCard}>
            <View style={styles.cardHeader}>
              <View style={styles.sportIconContainer}>
                <Text style={styles.sportIcon}>
                  {activity.sport === 'Badminton'
                    ? '🏸'
                    : activity.sport === 'Football'
                    ? '⚽'
                    : activity.sport === 'Tennis'
                    ? '🎾'
                    : activity.sport === 'Basketball'
                    ? '🏀'
                    : '🏏'}
                </Text>
              </View>
              <View style={styles.cardHeaderText}>
                <Text style={styles.sportName}>{activity.sport}</Text>
                <View style={styles.levelBadge}>
                  <TrendingUp
                    color={getLevelColor(activity.level)}
                    size={12}
                  />
                  <Text
                    style={[
                      styles.levelText,
                      { color: getLevelColor(activity.level) },
                    ]}
                  >
                    {activity.level}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.venueInfo}>
              <MapPin color={Colors.light.secondaryText} size={16} />
              <View style={styles.venueTextContainer}>
                <Text style={styles.venueName}>{activity.venue}</Text>
                <Text style={styles.venueLocation}>{activity.location}</Text>
              </View>
            </View>

            <View style={styles.timeInfo}>
              <Clock color={Colors.light.secondaryText} size={16} />
              <Text style={styles.timeText}>
                {activity.date} • {activity.time}
              </Text>
            </View>

            <View style={styles.playersInfo}>
              <Users color={Colors.light.primary} size={16} />
              <Text style={styles.playersText}>
                {activity.currentPlayers}/{activity.playersNeeded} players
              </Text>
              <View style={styles.spotsLeft}>
                <Text style={styles.spotsLeftText}>
                  {activity.playersNeeded - activity.currentPlayers} spots left
                </Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.organizerInfo}>
                <View style={styles.organizerAvatar}>
                  <Text style={styles.organizerInitial}>
                    {activity.organizer.charAt(0)}
                  </Text>
                </View>
                <Text style={styles.organizerName}>{activity.organizer}</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.joinButton,
                  isActivityJoined(activity.id) && styles.joinButtonJoined,
                ]}
                onPress={() => handleJoinActivity(activity.id)}
              >
                <Text style={styles.joinButtonText}>
                  {isActivityJoined(activity.id)
                    ? 'Leave'
                    : `Join • ₹${activity.price}`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      <TouchableOpacity
        style={styles.createButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          Alert.alert(
            'Create Activity',
            'Choose your sport and venue to create a new game:',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Create Game',
                onPress: () => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Alert.alert(
                    'Game Created! 🎉',
                    'Your game has been created. Players can now join!'
                  );
                },
              },
            ]
          );
        }}
      >
        <Text style={styles.createButtonText}>+ Create Activity</Text>
      </TouchableOpacity>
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
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.secondaryText,
    marginTop: 4,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },
  filterChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  activityCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sportIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sportIcon: {
    fontSize: 24,
  },
  cardHeaderText: {
    marginLeft: 12,
    flex: 1,
  },
  sportName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 4,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  venueInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  venueTextContainer: {
    marginLeft: 8,
    flex: 1,
  },
  venueName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  venueLocation: {
    fontSize: 13,
    color: Colors.light.secondaryText,
    marginTop: 2,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeText: {
    fontSize: 14,
    color: Colors.light.secondaryText,
    marginLeft: 8,
  },
  playersInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: Colors.light.background,
    borderRadius: 10,
    marginBottom: 16,
  },
  playersText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginLeft: 8,
    flex: 1,
  },
  spotsLeft: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FFF3E0',
  },
  spotsLeftText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  organizerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  organizerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  organizerInitial: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  organizerName: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.light.secondaryText,
    marginLeft: 8,
  },
  joinButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  joinButtonJoined: {
    backgroundColor: '#FF3B30',
  },
  joinButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  createButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: Colors.light.dark,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    opacity: 0.95,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomSpacing: {
    height: 80,
  },
});
