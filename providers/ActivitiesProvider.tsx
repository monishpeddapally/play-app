import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Activity } from '@/types';
import { activities as mockActivities } from '@/mocks/activities';

export const [ActivitiesProvider, useActivities] = createContextHook(() => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [joinedActivities, setJoinedActivities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      const storedActivities = await AsyncStorage.getItem('activities');
      const storedJoined = await AsyncStorage.getItem('joinedActivities');

      if (storedActivities) {
        setActivities(JSON.parse(storedActivities));
      } else {
        setActivities(mockActivities);
        await AsyncStorage.setItem('activities', JSON.stringify(mockActivities));
      }

      if (storedJoined) {
        setJoinedActivities(JSON.parse(storedJoined));
      }
    } catch (error) {
      console.error('Error loading activities:', error);
      setActivities(mockActivities);
    } finally {
      setIsLoading(false);
    }
  };

  const saveActivities = async (newActivities: Activity[]) => {
    try {
      await AsyncStorage.setItem('activities', JSON.stringify(newActivities));
      setActivities(newActivities);
    } catch (error) {
      console.error('Error saving activities:', error);
    }
  };

  const saveJoinedActivities = async (joined: string[]) => {
    try {
      await AsyncStorage.setItem('joinedActivities', JSON.stringify(joined));
      setJoinedActivities(joined);
    } catch (error) {
      console.error('Error saving joined activities:', error);
    }
  };

  const joinActivity = async (activityId: string) => {
    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    if (activity.currentPlayers >= activity.playersNeeded) {
      throw new Error('Activity is full');
    }

    const updatedActivities = activities.map((a) =>
      a.id === activityId ? { ...a, currentPlayers: a.currentPlayers + 1 } : a
    );

    await saveActivities(updatedActivities);

    const updatedJoined = [...joinedActivities, activityId];
    await saveJoinedActivities(updatedJoined);
  };

  const leaveActivity = async (activityId: string) => {
    const updatedActivities = activities.map((a) =>
      a.id === activityId
        ? { ...a, currentPlayers: Math.max(0, a.currentPlayers - 1) }
        : a
    );

    await saveActivities(updatedActivities);

    const updatedJoined = joinedActivities.filter((id) => id !== activityId);
    await saveJoinedActivities(updatedJoined);
  };

  const isActivityJoined = (activityId: string) => {
    return joinedActivities.includes(activityId);
  };

  return {
    activities,
    isLoading,
    joinActivity,
    leaveActivity,
    isActivityJoined,
  };
});
