import React from 'react';
import { useAppStore } from '@/store/AppStore';
import { ActiveWorkout } from './ActiveWorkout';
import { StartView } from './StartView';

export function WorkoutView() {
  const { activeWorkout } = useAppStore();
  return activeWorkout ? <ActiveWorkout /> : <StartView />;
}
