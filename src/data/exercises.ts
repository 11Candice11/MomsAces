/**
 * Exercise routines for the Move Hub (R10.6, design section 11). Each exercise shows a title,
 * description, icon, tip, steps, and safety note. Exercises can be seated or standing.
 */

export type ExerciseMode = 'seated' | 'standing';

export interface Exercise {
  id: string;
  mode: ExerciseMode;
  /** Display name (e.g., "Shoulder Rolls"). */
  name: string;
  /** Short name for stepper (e.g., "ROLLS"). */
  shortName: string;
  /** Duration in minutes. */
  durationMin: number;
  /** Icon name from the icon set. */
  icon: string;
  /** One-line description shown on collapsed card. */
  description: string;
  /** Short tip with icon (e.g., "Sit tall with feet flat"). */
  tip: string;
  /** Numbered steps for how to do the exercise. */
  steps: string[];
  /** Safety note shown when card is expanded. */
  takeCare: string;
  /** Short instruction for active exercise screen (max 3 lines). */
  shortInstruction: string;
  /** Rest note for active exercise screen. */
  restNote: string;
  /** Whether to prompt to switch sides halfway through. */
  switchSides: boolean;
  /** Optional image URL or local asset. */
  image?: string;
}

/** Constant: duration of each exercise in the active flow. */
export const EXERCISE_SECONDS = 30;

/**
 * All exercise routines. The Move Hub filters by mode and calculates totals dynamically.
 * Easy to extend: just add more objects to this array.
 */
export const ALL_EXERCISES: readonly Exercise[] = [
  // SEATED EXERCISES
  {
    id: 'shoulder-rolls',
    mode: 'seated',
    name: 'Shoulder Rolls',
    shortName: 'ROLLS',
    durationMin: 1,
    icon: 'rotate-right',
    description: 'Gentle backward rolls to loosen the neck and shoulders.',
    tip: 'Sit tall with feet flat',
    steps: [
      'Sit tall with your back supported and feet flat on the floor.',
      'Let your arms hang loosely by your sides.',
      'Lift your shoulders up toward your ears, then roll them slowly back and down in a big circle.',
      'Repeat about 10 times, breathing evenly.',
    ],
    takeCare: 'Keep the movement small and slow. Stop if you feel a pinch in the neck.',
    shortInstruction: 'Roll your shoulders slowly backward in big, gentle circles.',
    restNote: 'Rest anytime by letting your arms hang loose.',
    switchSides: false,
  },
  {
    id: 'arm-raises',
    mode: 'seated',
    name: 'Arm Raises',
    shortName: 'RAISES',
    durationMin: 1,
    icon: 'hand-back-left',
    description: 'Slowly reach for the sky at your own pace.',
    tip: 'Breathe deep as you reach',
    steps: [
      'Sit tall with your hands resting on your thighs.',
      'Breathe in and slowly lift both arms out to the sides and up overhead.',
      'Pause briefly at the top, then breathe out as you lower them.',
      'Repeat 8 to 10 times.',
    ],
    takeCare: 'Only raise your arms as high as is comfortable. Never force it.',
    shortInstruction: 'Gently lift both arms up to shoulder height, breathe calmly, and lower.',
    restNote: 'Rest anytime by lowering your hands to your lap.',
    switchSides: false,
  },
  {
    id: 'ankle-circles',
    mode: 'seated',
    name: 'Ankle Circles',
    shortName: 'CIRCLES',
    durationMin: 1,
    icon: 'refresh',
    description: 'Smooth circles to warm up ankles and legs and help circulation.',
    tip: 'Gentle fluid rotations',
    steps: [
      'Sit back in your chair and lift one foot slightly off the floor.',
      'Slowly draw a circle with your toes, 5 times clockwise, then 5 times anticlockwise.',
      'Switch to the other foot.',
    ],
    takeCare:
      'If lifting the foot is tiring, keep your toes on the floor and rotate the heel instead.',
    shortInstruction: 'Lift one foot and slowly circle your ankle, then switch feet.',
    restNote: 'Rest anytime by placing your foot back on the floor.',
    switchSides: true,
  },

  // STANDING EXERCISES (all done holding a chair or counter)
  {
    id: 'gentle-marching',
    mode: 'standing',
    name: 'Gentle Marching',
    shortName: 'MARCHING',
    durationMin: 1,
    icon: 'walk',
    description: 'Lift your knees one at a time, like a slow march on the spot.',
    tip: 'Hold the chair for balance',
    steps: [
      'Stand tall behind a sturdy chair, holding the back with both hands.',
      'Lift your right knee to a comfortable height, then lower it.',
      'Lift your left knee, then lower it.',
      'Keep a steady rhythm for about 1 minute.',
    ],
    takeCare: 'Keep your chest up and your eyes forward. Slow down if you feel breathless.',
    shortInstruction: 'Hold the chair and lift your knees one at a time in a slow march.',
    restNote: 'Rest anytime by standing still and holding the chair.',
    switchSides: false,
  },
  {
    id: 'heel-raises',
    mode: 'standing',
    name: 'Heel Raises',
    shortName: 'HEEL RAISES',
    durationMin: 1,
    icon: 'arrow-up',
    description: 'Rise onto your tiptoes to strengthen calves and ankles.',
    tip: 'Rise up slowly, lower slowly',
    steps: [
      'Stand with feet hip-width apart, holding the chair.',
      'Slowly rise onto your toes, pause for one second.',
      'Lower your heels slowly to the floor.',
      'Repeat 10 times.',
    ],
    takeCare: 'Do not let go of the chair. Keep your knees soft, not locked.',
    shortInstruction: 'Hold the chair and rise slowly onto your toes, then lower with control.',
    restNote: 'Rest anytime by sitting down in your chair.',
    switchSides: false,
  },
  {
    id: 'side-leg-swings',
    mode: 'standing',
    name: 'Side Leg Swings',
    shortName: 'LEG SWINGS',
    durationMin: 1,
    icon: 'swap-horizontal',
    description: 'Gently swing one leg out to the side to loosen hips and improve balance.',
    tip: 'Small, smooth swings',
    steps: [
      'Stand tall holding the chair with both hands.',
      'Shift your weight onto your left leg and lift your right leg slightly out to the side.',
      'Lower it back, keeping the movement slow and controlled.',
      'Repeat 8 times, then switch legs.',
    ],
    takeCare: 'Keep your toes pointing forward and do not lean sideways.',
    shortInstruction: 'Hold the chair and gently swing one leg out to the side, then switch.',
    restNote: 'Rest anytime by placing both feet on the floor.',
    switchSides: true,
  },
  {
    id: 'counter-pushups',
    mode: 'standing',
    name: 'Counter Push-Ups',
    shortName: 'PUSH-UPS',
    durationMin: 1,
    icon: 'hand-right',
    description: 'A gentle upper-body strengthener using a counter or sturdy wall.',
    tip: 'Stay steady against the counter',
    steps: [
      'Stand an arm\'s length from the kitchen counter and place your hands on the edge, shoulder-width apart.',
      'Bend your elbows to lean your chest towards the counter, keeping your back straight.',
      'Push back to standing.',
      'Repeat 8 times.',
    ],
    takeCare:
      'Make sure the counter is fixed and cannot slide. Keep your feet flat the whole time.',
    shortInstruction: 'Hands on the counter, bend your elbows slowly and push back up.',
    restNote: 'Rest anytime by stepping back and standing tall.',
    switchSides: false,
  },
] as const;

/** Gets exercises for a specific mode. */
export function getExercisesForMode(mode: ExerciseMode): Exercise[] {
  return ALL_EXERCISES.filter((ex) => ex.mode === mode);
}

/** Calculates total duration in minutes for a mode. */
export function getTotalDuration(mode: ExerciseMode): number {
  return getExercisesForMode(mode).reduce((sum, ex) => sum + ex.durationMin, 0);
}

/** Finds an exercise by ID. */
export function findExercise(id: string): Exercise | null {
  return ALL_EXERCISES.find((ex) => ex.id === id) ?? null;
}

/** Legacy export for backward compatibility with ExerciseSessionScreen. */
export const SEATED_EXERCISES = getExercisesForMode('seated');
export const EXERCISE_COUNT = SEATED_EXERCISES.length;
