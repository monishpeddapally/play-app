import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useUser } from './UserProvider';
import {
  StreakData,
  DEFAULT_STREAK,
  STREAK_KEY,
  DAILY_CHALLENGES,
  ACHIEVEMENTS,
  getTodayString,
  getYesterdayString,
  type DailyChallenge,
  type Achievement,
} from '@/constants/gamification';

const CHALLENGES_KEY = 'daily_challenges_progress';
const ACHIEVEMENTS_KEY = 'user_achievements';

interface ChallengeProgress {
  date: string;
  completed: Record<string, number>;
}

export const [StreakProvider, useStreak] = createContextHook(() => {
  const { user, isSignedIn } = useUser();
  const [streak, setStreak] = useState<StreakData>(DEFAULT_STREAK);
  const [challengeProgress, setChallengeProgress] = useState<ChallengeProgress>({
    date: getTodayString(),
    completed: {},
  });
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationXP, setCelebrationXP] = useState(0);
  const [celebrationMessage, setCelebrationMessage] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (isSignedIn && user) {
      loadData();
    }
  }, [isSignedIn, user?.id]);

  const loadData = async () => {
    try {
      const userId = user?.id || 'guest';
      const [streakStr, challengeStr, achieveStr] = await Promise.all([
        AsyncStorage.getItem(`${STREAK_KEY}_${userId}`),
        AsyncStorage.getItem(`${CHALLENGES_KEY}_${userId}`),
        AsyncStorage.getItem(`${ACHIEVEMENTS_KEY}_${userId}`),
      ]);

      if (streakStr) {
        const saved: StreakData = JSON.parse(streakStr);
        const today = getTodayString();
        const yesterday = getYesterdayString();

        if (saved.lastActiveDate !== today && saved.lastActiveDate !== yesterday) {
          const resetStreak: StreakData = {
            ...saved,
            currentStreak: 0,
          };
          setStreak(resetStreak);
          await AsyncStorage.setItem(`${STREAK_KEY}_${userId}`, JSON.stringify(resetStreak));
        } else {
          setStreak(saved);
        }
      }

      if (challengeStr) {
        const saved: ChallengeProgress = JSON.parse(challengeStr);
        const today = getTodayString();
        if (saved.date === today) {
          setChallengeProgress(saved);
        } else {
          setChallengeProgress({ date: today, completed: {} });
        }
      }

      if (achieveStr) {
        setUnlockedAchievements(JSON.parse(achieveStr));
      }

      setIsLoaded(true);
    } catch (error) {
      console.error('Failed to load gamification data:', error);
      setIsLoaded(true);
    }
  };

  const saveStreak = useCallback(async (data: StreakData) => {
    const userId = user?.id || 'guest';
    await AsyncStorage.setItem(`${STREAK_KEY}_${userId}`, JSON.stringify(data));
  }, [user?.id]);

  const saveChallenges = useCallback(async (data: ChallengeProgress) => {
    const userId = user?.id || 'guest';
    await AsyncStorage.setItem(`${CHALLENGES_KEY}_${userId}`, JSON.stringify(data));
  }, [user?.id]);

  const saveAchievements = useCallback(async (data: string[]) => {
    const userId = user?.id || 'guest';
    await AsyncStorage.setItem(`${ACHIEVEMENTS_KEY}_${userId}`, JSON.stringify(data));
  }, [user?.id]);

  const recordActivity = useCallback(async () => {
    const today = getTodayString();
    if (streak.lastActiveDate === today) return;

    const yesterday = getYesterdayString();
    const isConsecutive = streak.lastActiveDate === yesterday;

    const newStreak: StreakData = {
      currentStreak: isConsecutive ? streak.currentStreak + 1 : 1,
      longestStreak: Math.max(
        streak.longestStreak,
        isConsecutive ? streak.currentStreak + 1 : 1
      ),
      lastActiveDate: today,
      streakFreezes: streak.streakFreezes,
      totalActiveDays: streak.totalActiveDays + 1,
    };

    setStreak(newStreak);
    await saveStreak(newStreak);
    console.log('[Streak] Activity recorded, streak:', newStreak.currentStreak);
  }, [streak, saveStreak]);

  const triggerCelebration = useCallback((xp: number, message: string) => {
    setCelebrationXP(xp);
    setCelebrationMessage(message);
    setShowCelebration(true);
  }, []);

  const dismissCelebration = useCallback(() => {
    setShowCelebration(false);
  }, []);

  const recordChallengeProgress = useCallback(async (type: DailyChallenge['type']) => {
    const today = getTodayString();
    let progress = challengeProgress;
    if (progress.date !== today) {
      progress = { date: today, completed: {} };
    }

    const challenge = DAILY_CHALLENGES.find(c => c.type === type);
    if (!challenge) return;

    const current = progress.completed[challenge.id] || 0;
    if (current >= challenge.target) return;

    const updated: ChallengeProgress = {
      date: today,
      completed: {
        ...progress.completed,
        [challenge.id]: current + 1,
      },
    };

    setChallengeProgress(updated);
    await saveChallenges(updated);

    if (current + 1 >= challenge.target) {
      triggerCelebration(challenge.xpReward, `${challenge.title} Complete!`);
    }
  }, [challengeProgress, saveChallenges, triggerCelebration]);

  const checkAchievements = useCallback(async (stats: {
    gamesPlayed?: number;
    gamesHosted?: number;
    bookings?: number;
    friends?: number;
    streak?: number;
    xp?: number;
  }) => {
    const newUnlocked: string[] = [];

    for (const achievement of ACHIEVEMENTS) {
      if (unlockedAchievements.includes(achievement.id)) continue;

      let value = 0;
      switch (achievement.type) {
        case 'games_played': value = stats.gamesPlayed || 0; break;
        case 'games_hosted': value = stats.gamesHosted || 0; break;
        case 'bookings': value = stats.bookings || 0; break;
        case 'friends': value = stats.friends || 0; break;
        case 'streak': value = stats.streak || streak.currentStreak; break;
        case 'xp': value = stats.xp || 0; break;
      }

      if (value >= achievement.requirement) {
        newUnlocked.push(achievement.id);
      }
    }

    if (newUnlocked.length > 0) {
      const allUnlocked = [...unlockedAchievements, ...newUnlocked];
      setUnlockedAchievements(allUnlocked);
      await saveAchievements(allUnlocked);

      const firstNew = ACHIEVEMENTS.find(a => a.id === newUnlocked[0]);
      if (firstNew) {
        triggerCelebration(firstNew.xpReward, `Achievement: ${firstNew.title}`);
      }
    }
  }, [unlockedAchievements, streak.currentStreak, saveAchievements, triggerCelebration]);

  const todayChallenges = useMemo(() => {
    const today = getTodayString();
    const progress = challengeProgress.date === today ? challengeProgress.completed : {};
    return DAILY_CHALLENGES.map(challenge => ({
      ...challenge,
      current: progress[challenge.id] || 0,
      isComplete: (progress[challenge.id] || 0) >= challenge.target,
    }));
  }, [challengeProgress]);

  const completedChallengesCount = useMemo(() => {
    return todayChallenges.filter(c => c.isComplete).length;
  }, [todayChallenges]);

  const achievementsList = useMemo(() => {
    return ACHIEVEMENTS.map(a => ({
      ...a,
      unlocked: unlockedAchievements.includes(a.id),
    }));
  }, [unlockedAchievements]);

  return {
    streak,
    todayChallenges,
    completedChallengesCount,
    totalChallenges: DAILY_CHALLENGES.length,
    achievementsList,
    unlockedCount: unlockedAchievements.length,
    totalAchievements: ACHIEVEMENTS.length,
    showCelebration,
    celebrationXP,
    celebrationMessage,
    isLoaded,
    recordActivity,
    recordChallengeProgress,
    checkAchievements,
    triggerCelebration,
    dismissCelebration,
  };
});
