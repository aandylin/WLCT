import type { CustomExercise } from './types';

export const MUSCLE_GROUPS = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Quads', 'Hamstrings',
  'Glutes', 'Calves', 'Abs', 'Full Body', 'Cardio',
];

export const ATTACHMENTS = [
  'None', 'Barbell', 'Dumbbell', 'EZ Bar', 'Kettlebell', 'Machine', 'Smith Machine', 'Cable', 'Rope',
  'Straight Bar', 'V-Bar', 'Wide Grip Bar', 'Single Handle', 'Resistance Band', 'Bodyweight',
];

type Info = { primary: string; secondary: string[] };
const m = (primary: string, ...secondary: string[]): Info => ({ primary, secondary });

// Starter library: name -> muscles worked.
const LIBRARY: Record<string, Info> = {
  'Squat (Dumbbell)': m('Quads', 'Glutes'),
  'Romanian Deadlift (Dumbbell)': m('Hamstrings', 'Glutes'),
  'Squat (Bodyweight)': m('Quads', 'Glutes'),
  'Lunge (Bodyweight)': m('Quads', 'Glutes'),
  'Glute Bridge (Bodyweight)': m('Glutes', 'Hamstrings'),
  'Pike Push-up (Bodyweight)': m('Shoulders', 'Triceps'),
  'Inverted Row (Bodyweight)': m('Back', 'Biceps'),
  'Superman (Bodyweight)': m('Back', 'Glutes'),
  'Calf Raise (Dumbbell)': m('Calves'),
  'Calf Raise (Bodyweight)': m('Calves'),
  'Crunch (Bodyweight)': m('Abs'),
  'Bench Press (Barbell)': m('Chest', 'Triceps', 'Shoulders'),
  'Incline Bench Press (Barbell)': m('Chest', 'Shoulders', 'Triceps'),
  'Bench Press (Dumbbell)': m('Chest', 'Triceps', 'Shoulders'),
  'Incline Bench Press (Dumbbell)': m('Chest', 'Shoulders', 'Triceps'),
  'Chest Fly (Dumbbell)': m('Chest'),
  'Push-up (Bodyweight)': m('Chest', 'Triceps', 'Shoulders'),
  'Dip (Bodyweight)': m('Chest', 'Triceps'),
  'Overhead Press (Barbell)': m('Shoulders', 'Triceps'),
  'Shoulder Press (Dumbbell)': m('Shoulders', 'Triceps'),
  'Lateral Raise (Dumbbell)': m('Shoulders'),
  'Rear Delt Fly (Dumbbell)': m('Shoulders', 'Back'),
  'Face Pull (Rope)': m('Shoulders', 'Back'),
  'Bent Over Row (Barbell)': m('Back', 'Biceps'),
  'Bent Over Row (Dumbbell)': m('Back', 'Biceps'),
  'Seated Row (Cable)': m('Back', 'Biceps'),
  'Pull-up (Bodyweight)': m('Back', 'Biceps'),
  'Chin-up (Bodyweight)': m('Back', 'Biceps'),
  'Lat Pulldown (Cable)': m('Back', 'Biceps'),
  'Deadlift (Barbell)': m('Back', 'Glutes', 'Hamstrings'),
  'Romanian Deadlift (Barbell)': m('Hamstrings', 'Glutes', 'Back'),
  'Squat (Barbell)': m('Quads', 'Glutes'),
  'Front Squat (Barbell)': m('Quads', 'Glutes', 'Abs'),
  'Leg Press (Machine)': m('Quads', 'Glutes'),
  'Lunge (Dumbbell)': m('Quads', 'Glutes', 'Hamstrings'),
  'Bulgarian Split Squat (Dumbbell)': m('Quads', 'Glutes'),
  'Leg Extension (Machine)': m('Quads'),
  'Leg Curl (Machine)': m('Hamstrings'),
  'Hip Thrust (Barbell)': m('Glutes', 'Hamstrings'),
  'Calf Raise (Machine)': m('Calves'),
  'Curl (Barbell)': m('Biceps', 'Forearms'),
  'Curl (Dumbbell)': m('Biceps', 'Forearms'),
  'Hammer Curl (Dumbbell)': m('Biceps', 'Forearms'),
  'Triceps Pushdown (Cable)': m('Triceps'),
  'Skullcrusher (EZ Bar)': m('Triceps'),
  'Overhead Triceps Extension (Cable)': m('Triceps'),
  'Plank (Bodyweight)': m('Abs'),
  'Hanging Leg Raise (Bodyweight)': m('Abs'),
  'Crunch (Cable)': m('Abs'),
};

export const EXERCISE_LIBRARY: string[] = Object.keys(LIBRARY);

// "Triceps Extension" + "Rope" -> "Triceps Extension (Rope)"
export const exerciseName = (base: string, attachment?: string) =>
  attachment && attachment !== 'None' ? `${base.trim()} (${attachment})` : base.trim();

// Your own exercises win over the library. null = muscle group not set yet.
export function muscleInfo(name: string, custom: CustomExercise[]): Info | null {
  const key = name.trim().toLowerCase();
  const mine = custom.find((c) => c.name.toLowerCase() === key);
  if (mine) return m(mine.muscle);
  const found = EXERCISE_LIBRARY.find((n) => n.toLowerCase() === key);
  return found ? LIBRARY[found] : null;
}

// Library names used before attachments were added, for updating saved data once.
const OLD_NAMES: Record<string, string> = {
  'bench press': 'Bench Press (Barbell)',
  'incline bench press': 'Incline Bench Press (Barbell)',
  'dumbbell bench press': 'Bench Press (Dumbbell)',
  'incline dumbbell press': 'Incline Bench Press (Dumbbell)',
  'chest fly': 'Chest Fly (Dumbbell)',
  'push-up': 'Push-up (Bodyweight)',
  'dip': 'Dip (Bodyweight)',
  'overhead press': 'Overhead Press (Barbell)',
  'dumbbell shoulder press': 'Shoulder Press (Dumbbell)',
  'lateral raise': 'Lateral Raise (Dumbbell)',
  'rear delt fly': 'Rear Delt Fly (Dumbbell)',
  'face pull': 'Face Pull (Rope)',
  'barbell row': 'Bent Over Row (Barbell)',
  'dumbbell row': 'Bent Over Row (Dumbbell)',
  'seated cable row': 'Seated Row (Cable)',
  'pull-up': 'Pull-up (Bodyweight)',
  'chin-up': 'Chin-up (Bodyweight)',
  'lat pulldown': 'Lat Pulldown (Cable)',
  'deadlift': 'Deadlift (Barbell)',
  'romanian deadlift': 'Romanian Deadlift (Barbell)',
  'squat': 'Squat (Barbell)',
  'front squat': 'Front Squat (Barbell)',
  'leg press': 'Leg Press (Machine)',
  'lunge': 'Lunge (Dumbbell)',
  'bulgarian split squat': 'Bulgarian Split Squat (Dumbbell)',
  'leg extension': 'Leg Extension (Machine)',
  'leg curl': 'Leg Curl (Machine)',
  'hip thrust': 'Hip Thrust (Barbell)',
  'calf raise': 'Calf Raise (Machine)',
  'barbell curl': 'Curl (Barbell)',
  'dumbbell curl': 'Curl (Dumbbell)',
  'hammer curl': 'Hammer Curl (Dumbbell)',
  'triceps pushdown': 'Triceps Pushdown (Cable)',
  'skullcrusher': 'Skullcrusher (EZ Bar)',
  'overhead triceps extension': 'Overhead Triceps Extension (Cable)',
  'plank': 'Plank (Bodyweight)',
  'hanging leg raise': 'Hanging Leg Raise (Bodyweight)',
  'cable crunch': 'Crunch (Cable)',
};

export const upgradeName = (name: string) => OLD_NAMES[name.trim().toLowerCase()] ?? name;
