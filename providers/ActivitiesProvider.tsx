import { useState, useEffect } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { Activity } from '@/types';
import { activities as mockActivities } from '@/mocks/activities';
import { collection, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export const [ActivitiesProvider, useActivities] = createContextHook(() => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [joinedActivities, setJoinedActivities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      console.log('ActivitiesProvider: Auth state changed, user:', user?.uid || 'null');
      if (user) {
        loadActivities(user.uid);
      } else {
        console.log('ActivitiesProvider: No user, loading mock activities');
        setActivities(mockActivities);
        setJoinedActivities([]);
        setIsLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const loadActivities = async (userId: string) => {
    try {
      console.log('ActivitiesProvider: Loading activities for user:', userId);
      
      const activitiesSnapshot = await getDocs(collection(db, 'activities'));
      
      if (activitiesSnapshot.empty) {
        console.log('ActivitiesProvider: No activities in Firestore, using mock data');
        setActivities(mockActivities);
      } else {
        const loadedActivities: Activity[] = [];
        activitiesSnapshot.forEach((doc) => {
          loadedActivities.push({ id: doc.id, ...doc.data() } as Activity);
        });
        console.log('ActivitiesProvider: Loaded activities:', loadedActivities.length);
        setActivities(loadedActivities);
      }
      
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists() && userDoc.data().joinedActivities) {
        setJoinedActivities(userDoc.data().joinedActivities);
        console.log('ActivitiesProvider: Loaded joined activities:', userDoc.data().joinedActivities.length);
      } else {
        setJoinedActivities([]);
      }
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
      if (!auth.currentUser) {
        console.log('ActivitiesProvider: Cannot save joined activities, no user');
        return;
      }
      
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        joinedActivities: joined,
      });
      setJoinedActivities(joined);
      console.log('ActivitiesProvider: Saved joined activities:', joined.length);
    } catch (error) {
      console.error('Error saving joined activities:', error);
      throw error;
    }
  };

  const joinActivity = async (activityId: string) => {
    if (!auth.currentUser) {
      throw new Error('User must be authenticated to join activities');
    }

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    if (activity.currentPlayers >= activity.playersNeeded) {
      throw new Error('Activity is full');
    }

    try {
      await updateDoc(doc(db, 'activities', activityId), {
        currentPlayers: activity.currentPlayers + 1,
      });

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
    if (!auth.currentUser) {
      throw new Error('User must be authenticated');
    }

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    try {
      await updateDoc(doc(db, 'activities', activityId), {
        currentPlayers: Math.max(0, activity.currentPlayers - 1),
      });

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
