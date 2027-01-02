export const LEVELS = ['Beginner', 'Medium', 'Advanced'] as const;
export const GOALS = ['Gain muscle', 'Strength', 'Lose weight'] as const;
export const EQUIPMENT = ['Gym', 'Dumbbells', 'None'] as const;
export type Level = (typeof LEVELS)[number];
export type Goal = (typeof GOALS)[number];
export type Equipment = (typeof EQUIPMENT)[number];

// Exercises for each movement, in order: gym, dumbbells, no equipment. "B" = Bodyweight.
const B = 'Bodyweight';
const M: Record<string, [string, string, string]> = {
  press: ['Bench Press (Barbell)', 'Bench Press (Dumbbell)', `Push-up (${B})`],
  incline: ['Incline Bench Press (Dumbbell)', 'Incline Bench Press (Dumbbell)', `Dip (${B})`],
  shoulder: ['Overhead Press (Barbell)', 'Shoulder Press (Dumbbell)', `Pike Push-up (${B})`],
  raise: ['Lateral Raise (Dumbbell)', 'Lateral Raise (Dumbbell)', `Superman (${B})`],
  row: ['Bent Over Row (Barbell)', 'Bent Over Row (Dumbbell)', `Inverted Row (${B})`],
  pull: ['Lat Pulldown (Cable)', 'Rear Delt Fly (Dumbbell)', `Superman (${B})`],
  curl: ['Curl (Barbell)', 'Curl (Dumbbell)', `Inverted Row (${B})`],
  triceps: ['Triceps Pushdown (Cable)', 'Chest Fly (Dumbbell)', `Dip (${B})`],
  squat: ['Squat (Barbell)', 'Squat (Dumbbell)', `Squat (${B})`],
  hinge: ['Romanian Deadlift (Barbell)', 'Romanian Deadlift (Dumbbell)', `Glute Bridge (${B})`],
  lunge: ['Leg Press (Machine)', 'Lunge (Dumbbell)', `Lunge (${B})`],
  calf: ['Calf Raise (Machine)', 'Calf Raise (Dumbbell)', `Calf Raise (${B})`],
  abs: ['Crunch (Cable)', `Crunch (${B})`, `Crunch (${B})`],
};

type Day = [string, string]; // routine name, movements
const SPLITS: Record<string, Day[]> = {
  'Full Body': [['Full Body A', 'squat press row abs'], ['Full Body B', 'hinge shoulder pull calf'], ['Full Body C', 'lunge incline row curl']],
  'Upper Lower': [['Upper A', 'press row shoulder curl triceps'], ['Lower A', 'squat hinge calf abs'], ['Upper B', 'incline pull raise row triceps'], ['Lower B', 'hinge lunge squat calf abs']],
  'Push Pull Legs': [['Push A', 'press shoulder incline raise triceps'], ['Pull A', 'row pull curl abs'], ['Legs A', 'squat hinge lunge calf'],
    ['Push B', 'shoulder incline press raise triceps'], ['Pull B', 'pull row curl abs'], ['Legs B', 'hinge squat lunge calf']],
  'Arnold Split': [['Chest & Back A', 'press row incline pull'], ['Shoulders & Arms A', 'shoulder raise curl triceps'], ['Legs A', 'squat hinge calf abs'],
    ['Chest & Back B', 'incline pull press row'], ['Shoulders & Arms B', 'shoulder curl triceps raise'], ['Legs B', 'lunge hinge squat calf']],
};

const ABOUT: Record<Goal, string> = {
  'Gain muscle': 'Moderate reps with steady volume. Add a rep each week, then add weight once you hit the top of the range.',
  Strength: 'Low reps on more sets. Rest 2–3 minutes and add weight slowly while your form holds.',
  'Lose weight': 'Higher reps with short rests of 45–60 seconds. Weight loss depends mostly on eating, so pair this with the meal tracker.',
};

export const PROGRAMS = LEVELS.flatMap((level) =>
  GOALS.flatMap((goal) =>
    EQUIPMENT.map((equipment) => {
      const split = level === 'Beginner' ? 'Full Body' : level === 'Medium' ? 'Upper Lower'
        : goal === 'Gain muscle' ? 'Arnold Split' : 'Push Pull Legs';
      const [sets, min, max] = goal === 'Strength' ? [level === 'Beginner' ? 3 : 5, 4, 6]
        : goal === 'Lose weight' ? [3, 12, 15] : [level === 'Advanced' ? 4 : 3, 8, 12];
      const column = EQUIPMENT.indexOf(equipment);
      const kit = equipment === 'None' ? 'Bodyweight' : equipment === 'Gym' ? 'Gym' : 'Dumbbell';
      const aim = goal === 'Gain muscle' ? 'Muscle' : goal === 'Strength' ? 'Strength' : 'Lean';
      return {
        id: `${level}-${column}-${aim}`,
        name: `${kit} ${aim} ${split}`,
        level, goal, equipment,
        about: ABOUT[goal] + (equipment === 'None' ? ' Inverted rows use a sturdy table; dips use two stable surfaces.' : ''),
        routines: SPLITS[split].map(([name, moves]) => ({
          name,
          exercises: [...new Set(moves.split(' ').map((m) => M[m][column]))].map((ex) => ({ name: ex, sets, min, max })),
        })),
      };
    }),
  ),
);
export type Program = (typeof PROGRAMS)[number];
