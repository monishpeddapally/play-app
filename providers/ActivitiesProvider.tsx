import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Activity } from '@/types';
import { activities as mockActivities } from '@/mocks/activities';
import { useUser } from './UserProvider';

export const [ActivitiesProvider, useActivities] = createContextHook(() => {
  const [activities, setActivities] = useState<Activity[]>(mockActivities);
  const [joinedActivities, setJoinedActivities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isSignedIn } = useUser();

  useEffect(() => {
    if (isSignedIn && user) {
      loadActivities(user.id);
    } else {
      console.log('ActivitiesProvider: No user, loading mock activities');
      setActivities(mockActivities);
      setJoinedActivities([]);
      setIsLoading(false);
    }
  }, [isSignedIn, user]);

  const loadActivities = async (userId: string) => {
    try {
      console.log('ActivitiesProvider: Loading activities for user:', userId);
      
      setActivities(mockActivities);
      
      const stored = await AsyncStorage.getItem(`joinedActivities_${userId}`);
      const joined = stored ? JSON.parse(stored) : [];
      setJoinedActivities(joined);
      console.log('ActivitiesProvider: Loaded joined activities:', joined.length);
    } catch (error) {
      console.error('Error loading activities:', error);
      setActivities(mockActivities);
      setJoinedActivities([]);
    } finally {
      setIsLoading(false);
    }
  };

  const saveJoinedActivities = async (joined: string[]) => {
    try {
      if (!user) {
        console.log('ActivitiesProvider: Cannot save joined activities, no user');
        return;
      }
      
      await AsyncStorage.setItem(`joinedActivities_${user.id}`, JSON.stringify(joined));
      setJoinedActivities(joined);
      console.log('ActivitiesProvider: Saved joined activities:', joined.length);
    } catch (error) {
      console.error('Error saving joined activities:', error);
      throw error;
    }
  };

  const joinActivity = async (activityId: string) => {
    if (!user) {
      throw new Error('User must be authenticated to join activities');
    }

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    if (activity.currentPlayers >= activity.playersNeeded) {
      throw new Error('Activity is full');
    }

    try {
      const updatedActivities = activities.map((a) =>
        a.id === activityId ? { ...a, currentPlayers: a.currentPlayers + 1 } : a
      );
      setActivities(updatedActivities);

      const updatedJoined = [...joinedActivities, activityId];
      await saveJoinedActivities(updatedJoined);
    } catch (error) {
      console.error('Error joining activity:', error);
      throw error;
    }
  };

  const leaveActivity = async (activityId: string) => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    try {
      const updatedActivities = activities.map((a) =>
        a.id === activityId
          ? { ...a, currentPlayers: Math.max(0, a.currentPlayers - 1) }
          : a
      );
      setActivities(updatedActivities);

      const updatedJoined = joinedActivities.filter((id) => id !== activityId);
      await saveJoinedActivities(updatedJoined);
    } catch (error) {
      console.error('Error leaving activity:', error);
      throw error;
    }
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
